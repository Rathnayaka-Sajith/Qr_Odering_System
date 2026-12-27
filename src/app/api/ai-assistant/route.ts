import { NextRequest, NextResponse } from "next/server";
import { AI_DEFAULTS, AI_LIMITS } from "@/lib/ai/config";
import {
  AssistantCartItem,
  AssistantClientContext,
  AssistantHistoryMessage,
  generateVerifiedAssistantResponse,
} from "@/lib/ai/engine";
import {
  appendOrderedItemsToSession,
  loadAuthoritativeSession,
} from "@/lib/ai/session-store";
import { OrderedItemRecord, resolveMealIdFromTitle } from "@/lib/ai/types";

const ipRequestLog = new Map<string, number[]>();

function isRateLimited(clientIp: string): boolean {
  const now = Date.now();
  const timestamps = (ipRequestLog.get(clientIp) || []).filter(
    (timestamp) => now - timestamp < AI_LIMITS.rateLimitWindowMs
  );
  if (timestamps.length >= AI_LIMITS.rateLimitMaxRequests) {
    ipRequestLog.set(clientIp, timestamps);
    return true;
  }
  timestamps.push(now);
  ipRequestLog.set(clientIp, timestamps);
  return false;
}

function sanitizeIdentifier(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return fallback;
  return trimmed;
}

async function parseJsonBody(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await req.json();
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function sanitizeCartItems(rawCart: unknown): AssistantCartItem[] {
  if (!Array.isArray(rawCart)) return [];

  const sanitized: AssistantCartItem[] = [];
  for (const item of rawCart) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const id = Number(record.id);
    const price = Number(record.price);
    const quantity = Number(record.quantity);
    const title = typeof record.title === "string" ? record.title.trim() : "";

    if (!title || !Number.isFinite(id) || !Number.isFinite(price) || price < 0) continue;
    if (!Number.isFinite(quantity) || quantity <= 0) continue;

    sanitized.push({
      id,
      title,
      price,
      quantity: Math.min(AI_LIMITS.maxCartItemQuantity, Math.floor(quantity)),
      guestId: sanitizeIdentifier(record.guestId, AI_DEFAULTS.primaryGuestId, AI_LIMITS.maxGuestIdLength),
    });
  }
  return sanitized;
}

export async function GET(req: NextRequest) {
  try {
    const sessionId = sanitizeIdentifier(
      req.nextUrl.searchParams.get("sessionId"),
      AI_DEFAULTS.sessionId,
      AI_LIMITS.maxSessionIdLength
    );
    const state = await loadAuthoritativeSession(sessionId);
    return NextResponse.json({
      sessionId: state.sessionId,
      memory: state.memory,
      messages: state.messages,
      source: state.source,
    });
  } catch (error) {
    console.error("[GET /api/ai-assistant] Error:", error);
    return NextResponse.json(
      { error: "Failed to load AI session" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const body = await parseJsonBody(req);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sessionId = sanitizeIdentifier(
      body.sessionId,
      AI_DEFAULTS.sessionId,
      AI_LIMITS.maxSessionIdLength
    );
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "items must be a non-empty array" }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const orderedRecords: OrderedItemRecord[] = [];

    for (const rawItem of body.items) {
      if (!rawItem || typeof rawItem !== "object") continue;
      const item = rawItem as Record<string, unknown>;
      const title = typeof item.title === "string" ? item.title.trim() : "";
      const price = Number(item.price);
      const quantity = Number(item.quantity ?? 1);

      if (!title || !Number.isFinite(price) || price < 0 || !Number.isFinite(quantity) || quantity <= 0) {
        continue;
      }

      orderedRecords.push({
        mealId: resolveMealIdFromTitle(title),
        title,
        price,
        quantity: Math.min(AI_LIMITS.maxCartItemQuantity, Math.max(1, Math.floor(quantity))),
        guestId: sanitizeIdentifier(item.guestId, AI_DEFAULTS.primaryGuestId, AI_LIMITS.maxGuestIdLength),
        orderedAt: nowIso,
      });
    }

    if (orderedRecords.length === 0) {
      return NextResponse.json({ error: "No valid order items provided" }, { status: 400 });
    }

    const updatedMemory = await appendOrderedItemsToSession(sessionId, orderedRecords);
    return NextResponse.json({ sessionId, memory: updatedMemory });
  } catch (error) {
    console.error("[PATCH /api/ai-assistant] Error:", error);
    return NextResponse.json(
      { error: "Failed to archive ordered items" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local-client";

  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      {
        reply:
          "You're sending messages a little too fast! Please wait a few seconds before asking another question.",
        suggestions: undefined,
        provider: "rate-limiter",
      },
      { status: 429 }
    );
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }

  if (rawMessage.length > AI_LIMITS.maxMessageLength) {
    return NextResponse.json(
      {
        reply: `Please keep your question under ${AI_LIMITS.maxMessageLength} characters so I can give you the fastest, clearest menu advice!`,
        suggestions: undefined,
        provider: "input-validator",
      },
      { status: 200 }
    );
  }

  try {
    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const history: AssistantHistoryMessage[] = rawHistory
      .filter(
        (entry: unknown): entry is AssistantHistoryMessage =>
          Boolean(entry) &&
          typeof entry === "object" &&
          ((entry as AssistantHistoryMessage).role === "user" ||
            (entry as AssistantHistoryMessage).role === "ai") &&
          typeof (entry as AssistantHistoryMessage).text === "string"
      )
      .slice(-AI_LIMITS.maxHistoryTurns);

    const bodyContext: AssistantClientContext =
      body.context && typeof body.context === "object"
        ? (body.context as AssistantClientContext)
        : {};

    const rawTipPercent = Number(bodyContext.tipPercent);
    const tipPercent = Number.isFinite(rawTipPercent)
      ? Math.max(0, Math.min(100, rawTipPercent))
      : undefined;

    const rawTableNumber = Number(bodyContext.tableNumber);
    const tableNumber =
      Number.isInteger(rawTableNumber) && rawTableNumber > 0
        ? rawTableNumber
        : AI_DEFAULTS.tableNumber;

    const mergedContext: AssistantClientContext = {
      ...bodyContext,
      sessionId: sanitizeIdentifier(
        body.sessionId ?? bodyContext.sessionId,
        AI_DEFAULTS.sessionId,
        AI_LIMITS.maxSessionIdLength
      ),
      guestId: sanitizeIdentifier(
        body.guestId ?? bodyContext.guestId,
        AI_DEFAULTS.primaryGuestId,
        AI_LIMITS.maxGuestIdLength
      ),
      restaurantId: sanitizeIdentifier(
        bodyContext.restaurantId,
        AI_DEFAULTS.restaurantId,
        AI_LIMITS.maxSessionIdLength
      ),
      tableNumber,
      tipPercent,
      cart: sanitizeCartItems(bodyContext.cart),
      activeDishId:
        body.activeDishId !== undefined
          ? (body.activeDishId as number | null)
          : bodyContext.activeDishId ?? null,
    };

    const result = await generateVerifiedAssistantResponse(rawMessage, history, mergedContext);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[API /api/ai-assistant] Error:", error);
    return NextResponse.json(
      {
        reply:
          "Sorry, something went wrong on our side. Please try sending your message again.",
        suggestions: undefined,
      },
      { status: 500 }
    );
  }
}
