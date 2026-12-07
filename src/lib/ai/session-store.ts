import { MenuItem } from "@/lib/data";
import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import {
  DEFAULT_TABLE_MEMORY,
  OrderedItemRecord,
  TableAIMemory,
  normalizeTableMemory,
} from "./types";

export interface StoredAIMessage {
  id: string;
  role: "user" | "ai";
  text: string;
  guestId?: string | null;
  suggestions?: MenuItem[];
  createdAt: string;
}

export interface AuthoritativeSessionState {
  sessionId: string;
  memory: TableAIMemory;
  messages: StoredAIMessage[];
  source: "supabase" | "memory-store";
}

const DB_SESSION_TIMEOUT_MS = 5_000;
const MAX_HISTORY_LOAD = 16;

// Server-side in-process fallback store (used when DATABASE_URL is absent or DB is unreachable)
const inMemorySessions = new Map<
  string,
  { memory: TableAIMemory; messages: StoredAIMessage[] }
>();

// Tracks in-flight background Supabase writes per sessionId to guarantee read-after-write consistency
const pendingSessionWrites = new Map<string, Promise<void>>();

export function clearInMemorySessionStore(): void {
  inMemorySessions.clear();
  pendingSessionWrites.clear();
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Session DB timeout")), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function getOrCreateLocalSession(sessionId: string): {
  memory: TableAIMemory;
  messages: StoredAIMessage[];
} {
  let entry = inMemorySessions.get(sessionId);
  if (!entry) {
    entry = {
      memory: normalizeTableMemory(DEFAULT_TABLE_MEMORY),
      messages: [],
    };
    inMemorySessions.set(sessionId, entry);
  }
  return entry;
}

export async function loadAuthoritativeSession(
  sessionId = "ORD-7548214"
): Promise<AuthoritativeSessionState> {
  const sid = sessionId || "ORD-7548214";

  // Ensure any in-flight background write for this session finishes before reading DB
  const inFlight = pendingSessionWrites.get(sid);
  if (inFlight) {
    await inFlight.catch(() => {});
  }

  if (!process.env.DATABASE_URL) {
    const local = getOrCreateLocalSession(sid);
    return {
      sessionId: sid,
      memory: normalizeTableMemory(local.memory),
      messages: local.messages.slice(-MAX_HISTORY_LOAD),
      source: "memory-store",
    };
  }

  try {
    const [sessionRow, dbMessages] = await withTimeout(
      Promise.all([
        prisma.orderSession.findUnique({
          where: { OrderSessionID: sid },
          select: { OrderSessionID: true, aiMemory: true },
        }),
        prisma.aIMessage.findMany({
          where: { OrderSessionID: sid },
          orderBy: { CreatedAt: "desc" },
          take: MAX_HISTORY_LOAD,
        }),
      ]),
      DB_SESSION_TIMEOUT_MS
    );

    if (!sessionRow) {
      const local = getOrCreateLocalSession(sid);
      return {
        sessionId: sid,
        memory: normalizeTableMemory(local.memory),
        messages: local.messages.slice(-MAX_HISTORY_LOAD),
        source: "memory-store",
      };
    }

    const chronological = [...dbMessages].reverse().map((m) => ({
      id: m.MessageID,
      role: (m.Role === "assistant" ? "ai" : "user") as "user" | "ai",
      text: m.Content,
      guestId: m.GuestID,
      suggestions: Array.isArray(m.SuggestionsJson)
        ? (m.SuggestionsJson as unknown as MenuItem[])
        : undefined,
      createdAt: m.CreatedAt.toISOString(),
    }));

    const normalizedMem = normalizeTableMemory(sessionRow.aiMemory);
    // Keep in-memory mirror warm in case of transient DB hiccup
    inMemorySessions.set(sid, {
      memory: normalizedMem,
      messages: chronological,
    });

    return {
      sessionId: sid,
      memory: normalizedMem,
      messages: chronological,
      source: "supabase",
    };
  } catch (err) {
    console.warn("[SessionStore] Failed to load from Supabase, using fallback store:", err);
    const local = getOrCreateLocalSession(sid);
    return {
      sessionId: sid,
      memory: normalizeTableMemory(local.memory),
      messages: local.messages.slice(-MAX_HISTORY_LOAD),
      source: "memory-store",
    };
  }
}

export function persistTurnInBackground(
  sessionId = "ORD-7548214",
  guestId = "g1",
  userText: string,
  assistantReply: string,
  suggestions: MenuItem[] | undefined,
  updatedMemory: TableAIMemory
): void {
  const sid = sessionId || "ORD-7548214";
  const nowMs = Date.now();
  const userCreatedAt = new Date(nowMs);
  const assistantCreatedAt = new Date(nowMs + 10);
  const randSuffix = Math.random().toString(36).slice(2, 8);
  const userMsgId = `u-${nowMs}-${randSuffix}`;
  const assistantMsgId = `a-${nowMs + 10}-${randSuffix}`;

  // 1. Synchronously update in-memory mirror in 0ms
  const local = getOrCreateLocalSession(sid);
  local.memory = normalizeTableMemory(updatedMemory);
  local.messages.push(
    {
      id: userMsgId,
      role: "user",
      text: userText,
      guestId,
      createdAt: userCreatedAt.toISOString(),
    },
    {
      id: assistantMsgId,
      role: "ai",
      text: assistantReply,
      guestId,
      suggestions: suggestions && suggestions.length > 0 ? suggestions : undefined,
      createdAt: assistantCreatedAt.toISOString(),
    }
  );
  if (local.messages.length > 40) {
    local.messages = local.messages.slice(-40);
  }

  if (!process.env.DATABASE_URL) {
    return;
  }

  // 2. Fire non-blocking background write to Supabase OrderSession + AIMessage
  const prevWrite = pendingSessionWrites.get(sid) || Promise.resolve();
  const bgWrite = prevWrite
    .catch(() => {})
    .then(async () => {
      const suggestionsJsonValue =
        suggestions && suggestions.length > 0
          ? (suggestions as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull;

      await withTimeout(
        prisma.$transaction([
          prisma.orderSession.update({
            where: { OrderSessionID: sid },
            data: { aiMemory: updatedMemory as unknown as Prisma.InputJsonValue },
          }),
          prisma.aIMessage.createMany({
            data: [
              {
                MessageID: userMsgId,
                OrderSessionID: sid,
                GuestID: guestId,
                Role: "user",
                Content: userText,
                CreatedAt: userCreatedAt,
              },
              {
                MessageID: assistantMsgId,
                OrderSessionID: sid,
                GuestID: guestId,
                Role: "assistant",
                Content: assistantReply,
                SuggestionsJson: suggestionsJsonValue,
                CreatedAt: assistantCreatedAt,
              },
            ],
          }),
        ]),
        DB_SESSION_TIMEOUT_MS
      );
    })
    .catch((err) => {
      console.warn("[SessionStore] Background Supabase persist failed (kept in memory store):", err);
    })
    .finally(() => {
      if (pendingSessionWrites.get(sid) === bgWrite) {
        pendingSessionWrites.delete(sid);
      }
    });

  pendingSessionWrites.set(sid, bgWrite);
}

export async function saveAuthoritativeTurn(
  sessionId = "ORD-7548214",
  guestId = "g1",
  userText: string,
  assistantReply: string,
  suggestions: MenuItem[] | undefined,
  updatedMemory: TableAIMemory
): Promise<void> {
  persistTurnInBackground(sessionId, guestId, userText, assistantReply, suggestions, updatedMemory);
  const sid = sessionId || "ORD-7548214";
  const inFlight = pendingSessionWrites.get(sid);
  if (inFlight) {
    await inFlight;
  }
}

export async function appendOrderedItemsToSession(
  sessionId = "ORD-7548214",
  items: OrderedItemRecord[]
): Promise<TableAIMemory> {
  const sid = sessionId || "ORD-7548214";
  const current = await loadAuthoritativeSession(sid);
  const nextMemory: TableAIMemory = {
    ...current.memory,
    orderedItems: [...current.memory.orderedItems, ...items],
  };

  const local = getOrCreateLocalSession(sid);
  local.memory = nextMemory;

  if (process.env.DATABASE_URL) {
    try {
      await withTimeout(
        prisma.orderSession.update({
          where: { OrderSessionID: sid },
          data: { aiMemory: nextMemory as unknown as Prisma.InputJsonValue },
        }),
        DB_SESSION_TIMEOUT_MS
      );
    } catch (err) {
      console.warn("[SessionStore] Failed to persist orderedItems to Supabase:", err);
    }
  }

  return nextMemory;
}
