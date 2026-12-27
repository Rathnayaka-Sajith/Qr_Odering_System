import { Prisma } from "@/generated/prisma/client";
import { MenuItem } from "@/lib/data";
import { prisma } from "@/lib/db";
import { AI_DEFAULTS, AI_LIMITS, withTimeout } from "./config";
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

// Fallback store used when DATABASE_URL is missing or Supabase is unreachable.
const inMemorySessions = new Map<
  string,
  { memory: TableAIMemory; messages: StoredAIMessage[] }
>();

// Tracks in-flight writes per session so back-to-back reads see the latest state.
const pendingSessionWrites = new Map<string, Promise<void>>();

export function clearInMemorySessionStore(): void {
  inMemorySessions.clear();
  pendingSessionWrites.clear();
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

/**
 * Loads table AI memory and the most recent chat turns from Supabase.
 */
export async function loadAuthoritativeSession(
  sessionId: string = AI_DEFAULTS.sessionId
): Promise<AuthoritativeSessionState> {
  const resolvedSessionId = sessionId || AI_DEFAULTS.sessionId;

  const inFlight = pendingSessionWrites.get(resolvedSessionId);
  if (inFlight) {
    await inFlight.catch(() => {});
  }

  if (!process.env.DATABASE_URL) {
    const local = getOrCreateLocalSession(resolvedSessionId);
    return {
      sessionId: resolvedSessionId,
      memory: normalizeTableMemory(local.memory),
      messages: local.messages.slice(-AI_LIMITS.maxHistoryTurns),
      source: "memory-store",
    };
  }

  try {
    const [sessionRow, dbMessages] = await withTimeout(
      Promise.all([
        prisma.orderSession.findUnique({
          where: { OrderSessionID: resolvedSessionId },
          select: { OrderSessionID: true, aiMemory: true },
        }),
        prisma.aIMessage.findMany({
          where: { OrderSessionID: resolvedSessionId },
          orderBy: { CreatedAt: "desc" },
          take: AI_LIMITS.maxHistoryTurns,
        }),
      ]),
      AI_LIMITS.sessionDbTimeoutMs,
      "Session DB load"
    );

    if (!sessionRow) {
      const local = getOrCreateLocalSession(resolvedSessionId);
      return {
        sessionId: resolvedSessionId,
        memory: normalizeTableMemory(local.memory),
        messages: local.messages.slice(-AI_LIMITS.maxHistoryTurns),
        source: "memory-store",
      };
    }

    const chronologicalMessages = [...dbMessages].reverse().map((row) => ({
      id: row.MessageID,
      role: (row.Role === "assistant" ? "ai" : "user") as "user" | "ai",
      text: row.Content,
      guestId: row.GuestID,
      suggestions: Array.isArray(row.SuggestionsJson)
        ? (row.SuggestionsJson as unknown as MenuItem[])
        : undefined,
      createdAt: row.CreatedAt.toISOString(),
    }));

    const normalizedMemory = normalizeTableMemory(sessionRow.aiMemory);
    inMemorySessions.set(resolvedSessionId, {
      memory: normalizedMemory,
      messages: chronologicalMessages,
    });

    return {
      sessionId: resolvedSessionId,
      memory: normalizedMemory,
      messages: chronologicalMessages,
      source: "supabase",
    };
  } catch (err) {
    console.warn("[SessionStore] Failed to load from Supabase, using fallback store:", err);
    const local = getOrCreateLocalSession(resolvedSessionId);
    return {
      sessionId: resolvedSessionId,
      memory: normalizeTableMemory(local.memory),
      messages: local.messages.slice(-AI_LIMITS.maxHistoryTurns),
      source: "memory-store",
    };
  }
}

/**
 * Updates local memory immediately and persists the turn to Supabase without blocking the reply.
 */
export function persistTurnInBackground(
  sessionId: string = AI_DEFAULTS.sessionId,
  guestId: string = AI_DEFAULTS.primaryGuestId,
  userText: string,
  assistantReply: string,
  suggestions: MenuItem[] | undefined,
  updatedMemory: TableAIMemory
): void {
  const resolvedSessionId = sessionId || AI_DEFAULTS.sessionId;
  const nowMs = Date.now();
  const userCreatedAt = new Date(nowMs);
  // Stagger assistant timestamp by 10ms so DESC ordering always preserves turn order.
  const assistantCreatedAt = new Date(nowMs + 10);
  const idSuffix = Math.random().toString(36).slice(2, 8);
  const userMessageId = `u-${nowMs}-${idSuffix}`;
  const assistantMessageId = `a-${nowMs + 10}-${idSuffix}`;

  const local = getOrCreateLocalSession(resolvedSessionId);
  local.memory = normalizeTableMemory(updatedMemory);
  local.messages.push(
    {
      id: userMessageId,
      role: "user",
      text: userText,
      guestId,
      createdAt: userCreatedAt.toISOString(),
    },
    {
      id: assistantMessageId,
      role: "ai",
      text: assistantReply,
      guestId,
      suggestions: suggestions && suggestions.length > 0 ? suggestions : undefined,
      createdAt: assistantCreatedAt.toISOString(),
    }
  );
  if (local.messages.length > AI_LIMITS.maxMemoryMessages) {
    local.messages = local.messages.slice(-AI_LIMITS.maxMemoryMessages);
  }

  if (!process.env.DATABASE_URL) {
    return;
  }

  const previousWrite = pendingSessionWrites.get(resolvedSessionId) || Promise.resolve();
  const backgroundWrite = previousWrite
    .catch(() => {})
    .then(async () => {
      const suggestionsJsonValue =
        suggestions && suggestions.length > 0
          ? (suggestions as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull;

      await withTimeout(
        prisma.$transaction([
          prisma.orderSession.update({
            where: { OrderSessionID: resolvedSessionId },
            data: { aiMemory: updatedMemory as unknown as Prisma.InputJsonValue },
          }),
          prisma.aIMessage.createMany({
            data: [
              {
                MessageID: userMessageId,
                OrderSessionID: resolvedSessionId,
                GuestID: guestId,
                Role: "user",
                Content: userText,
                CreatedAt: userCreatedAt,
              },
              {
                MessageID: assistantMessageId,
                OrderSessionID: resolvedSessionId,
                GuestID: guestId,
                Role: "assistant",
                Content: assistantReply,
                SuggestionsJson: suggestionsJsonValue,
                CreatedAt: assistantCreatedAt,
              },
            ],
          }),
        ]),
        AI_LIMITS.sessionDbTimeoutMs,
        "Session DB persist"
      );
    })
    .catch((err) => {
      console.warn("[SessionStore] Background Supabase persist failed (kept in memory store):", err);
    })
    .finally(() => {
      if (pendingSessionWrites.get(resolvedSessionId) === backgroundWrite) {
        pendingSessionWrites.delete(resolvedSessionId);
      }
    });

  pendingSessionWrites.set(resolvedSessionId, backgroundWrite);
}

export async function saveAuthoritativeTurn(
  sessionId: string = AI_DEFAULTS.sessionId,
  guestId: string = AI_DEFAULTS.primaryGuestId,
  userText: string,
  assistantReply: string,
  suggestions: MenuItem[] | undefined,
  updatedMemory: TableAIMemory
): Promise<void> {
  persistTurnInBackground(sessionId, guestId, userText, assistantReply, suggestions, updatedMemory);
  const resolvedSessionId = sessionId || AI_DEFAULTS.sessionId;
  const inFlight = pendingSessionWrites.get(resolvedSessionId);
  if (inFlight) {
    await inFlight;
  }
}

/**
 * Appends placed order records into the session's aiMemory JSONB column.
 */
export async function appendOrderedItemsToSession(
  sessionId: string = AI_DEFAULTS.sessionId,
  items: OrderedItemRecord[]
): Promise<TableAIMemory> {
  const resolvedSessionId = sessionId || AI_DEFAULTS.sessionId;
  const current = await loadAuthoritativeSession(resolvedSessionId);
  const nextMemory: TableAIMemory = {
    ...current.memory,
    orderedItems: [...current.memory.orderedItems, ...items],
  };

  const local = getOrCreateLocalSession(resolvedSessionId);
  local.memory = nextMemory;

  if (process.env.DATABASE_URL) {
    try {
      await withTimeout(
        prisma.orderSession.update({
          where: { OrderSessionID: resolvedSessionId },
          data: { aiMemory: nextMemory as unknown as Prisma.InputJsonValue },
        }),
        AI_LIMITS.sessionDbTimeoutMs,
        "Session orderedItems update"
      );
    } catch (err) {
      console.warn("[SessionStore] Failed to persist orderedItems to Supabase:", err);
    }
  }

  return nextMemory;
}
