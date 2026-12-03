import { NextRequest, NextResponse } from "next/server";
import {
  generateVerifiedAssistantResponse,
  AssistantClientContext,
  AssistantHistoryMessage,
} from "@/lib/ai/engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const history: AssistantHistoryMessage[] = Array.isArray(body.history)
      ? body.history
      : [];
    const context: AssistantClientContext =
      body.context && typeof body.context === "object" ? body.context : {};

    const result = await generateVerifiedAssistantResponse(
      message,
      history,
      context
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
