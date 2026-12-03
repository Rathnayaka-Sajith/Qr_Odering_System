export type AIProviderType = "openrouter" | "gemini";

export interface LLMJsonOutput {
  reply: string;
  suggestedItemIds?: number[];
  isOutOfScope?: boolean;
  clientAction?: {
    type: "ADD_TO_CART" | "NAVIGATE" | "FILTER_CATEGORY" | "OPEN_MEAL" | "NONE";
    mealId?: number;
    portionIdx?: number;
    quantity?: number;
    route?: string;
    category?: string;
  };
}

function extractJsonObject(raw: string): LLMJsonOutput | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace === -1) return null;
    const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    if (typeof parsed.reply === "string" && parsed.reply.trim().length > 0) {
      return parsed as LLMJsonOutput;
    }
    return null;
  } catch {
    return null;
  }
}

export async function callConfiguredLLM(
  systemPrompt: string,
  userPrompt: string
): Promise<{ data: LLMJsonOutput | null; providerUsed: string }> {
  const configuredProvider = (process.env.AI_PROVIDER || "openrouter").toLowerCase() as AIProviderType;
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  // 1. Try paid Gemini API if explicitly selected or if only GEMINI_API_KEY is present
  if ((configuredProvider === "gemini" && geminiKey) || (!openRouterKey && geminiKey)) {
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);

      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const parsed = extractJsonObject(text);
        if (parsed) {
          return { data: parsed, providerUsed: `gemini:${model}` };
        }
      }
    } catch (err) {
      console.warn("[AIProvider] Gemini API fallback to local engine:", err);
    }
  }

  // 2. Try OpenRouter API (default active provider)
  if (openRouterKey) {
    const model = process.env.OPENROUTER_MODEL || "google/gemini-2.0-flash-001";
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openRouterKey}`,
          "HTTP-Referer": process.env.NEXTAUTH_URL || "http://localhost:3000",
          "X-Title": "Colombo Bistro Q-Menu AI Assistant",
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content || "";
        const parsed = extractJsonObject(content);
        if (parsed) {
          return { data: parsed, providerUsed: `openrouter:${model}` };
        }
      }
    } catch (err) {
      console.warn("[AIProvider] OpenRouter API fallback to local engine:", err);
    }
  }

  return { data: null, providerUsed: "local-verified-engine" };
}
