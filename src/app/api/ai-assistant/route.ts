import { NextRequest, NextResponse } from "next/server";
import {
  generateVerifiedAssistantResponse,
  AssistantClientContext,
  AssistantHistoryMessage,
} from "@/lib/ai/engine";
import {
  appendOrderedItemsToSession,
  loadAuthoritativeSession,
} from "@/lib/ai/session-store";
import { OrderedItemRecord, resolveMealIdFromTitle } from "@/lib/ai/types";

const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_TURNS = 16;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 25;

const ipRequestLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipRequestLog.get(ip) || []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequestLog.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipRequestLog.set(ip, timestamps);
  return false;
}

export async function GET(req: NextRequest) {
  try {
    const sessionId =
      req.nextUrl.searchParams.get("sessionId")?.trim() || "ORD-7548214";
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
  try {
    const body = await req.json();
    const sessionId =
      typeof body.sessionId === "string" && body.sessionId.trim()
        ? body.sessionId.trim()
        : "ORD-7548214";
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const nowIso = new Date().toISOString();

    const orderedRecords: OrderedItemRecord[] = rawItems
      .filter(
        (item: unknown): item is { title: string; price: number; quantity: number; guestId?: string } =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as { title?: unknown }).title === "string"
      )
      .map((item: { title: string; price: number; quantity: number; guestId?: string }) => ({
        mealId: resolveMealIdFromTitle(item.title),
        title: item.title,
        price: Number(item.price || 0),
        quantity: Math.max(1, Number(item.quantity || 1)),
        guestId: typeof item.guestId === "string" && item.guestId.trim() ? item.guestId.trim() : "g1",
        orderedAt: nowIso,
      }));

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
  try {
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

    const body = await req.json();
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";

    if (!rawMessage) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          reply: `Please keep your question under ${MAX_MESSAGE_LENGTH} characters so I can give you the fastest, clearest menu advice!`,
          suggestions: undefined,
          provider: "input-validator",
        },
        { status: 200 }
      );
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const history: AssistantHistoryMessage[] = rawHistory
      .filter(
        (m: unknown): m is AssistantHistoryMessage =>
          Boolean(m) &&
          typeof m === "object" &&
          ((m as AssistantHistoryMessage).role === "user" ||
            (m as AssistantHistoryMessage).role === "ai") &&
          typeof (m as AssistantHistoryMessage).text === "string"
      )
      .slice(-MAX_HISTORY_TURNS);

    const bodyContext: AssistantClientContext =
      body.context && typeof body.context === "object" ? body.context : {};

    // Support lean top-level { sessionId, guestId, activeDishId } as well as nested context
    const mergedContext: AssistantClientContext = {
      ...bodyContext,
      sessionId:
        typeof body.sessionId === "string" && body.sessionId.trim()
          ? body.sessionId.trim()
          : bodyContext.sessionId || "ORD-7548214",
      guestId:
        typeof body.guestId === "string" && body.guestId.trim()
          ? body.guestId.trim()
          : bodyContext.guestId || "g1",
      activeDishId:
        body.activeDishId !== undefined
          ? body.activeDishId
          : bodyContext.activeDishId ?? null,
    };

    const result = await generateVerifiedAssistantResponse(
      rawMessage,
      history,
      mergedContext
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("[API /api/ai-assistant] Error:", error);
    return NextResponse.json(
      {
        reply:
          "I'm here to help you with Colombo Bistro's menu, portion sizes, and checkout! What are you in the mood to eat today?",
        suggestions: undefined,
      },
      { status: 200 }
    );
  }
}
