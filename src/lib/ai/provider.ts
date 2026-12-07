import https from "node:https";
import dns from "node:dns";
import net from "node:net";
import { MemoryPatch } from "./types";

// Fix Node.js v20 Undici / dual-stack IPv6 SYN blackhole hangs on macOS & Sri Lanka ISPs
try {
  dns.setDefaultResultOrder("ipv4first");
  if (typeof net.setDefaultAutoSelectFamily === "function") {
    net.setDefaultAutoSelectFamily(false);
  }
} catch {
  // Ignore if unsupported in runtime
}

const ipv4HttpsAgent = new https.Agent({
  keepAlive: false,
  maxSockets: 12,
  family: 4,
});

export type AIProviderType = "gemini";

export interface LLMClientActionItem {
  mealId: number;
  portionIdx?: number;
  quantity?: number;
  guestId?: string;
}

export interface LLMJsonOutput {
  reply: string;
  suggestedItemIds?: number[];
  isOutOfScope?: boolean;
  memoryPatch?: MemoryPatch;
  quickChips?: string[];
  clientAction?: {
    type: "ADD_TO_CART" | "NAVIGATE" | "NONE";
    mealId?: number;
    portionIdx?: number;
    quantity?: number;
    guestId?: string;
    items?: LLMClientActionItem[];
    route?: string | null;
  };
}

export interface ProviderChatMessage {
  role: "user" | "assistant";
  content: string;
}

const GEMINI_PRIMARY_TIMEOUT_MS = 12_000;
const GEMINI_FALLBACK_TIMEOUT_MS = 10_000;

// Google AI Studio Gemini API OpenAPI-subset responseSchema
export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  required: ["reply", "suggestedItemIds", "isOutOfScope", "quickChips", "clientAction"],
  properties: {
    reply: { type: "STRING" },
    suggestedItemIds: {
      type: "ARRAY",
      items: { type: "INTEGER" },
    },
    isOutOfScope: { type: "BOOLEAN" },
    memoryPatch: {
      type: "OBJECT",
      properties: {
        partySize: { type: "INTEGER", nullable: true },
        pendingOrder: { type: "STRING", nullable: true },
        newNotes: { type: "ARRAY", items: { type: "STRING" } },
        upsertGuests: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            required: ["id"],
            properties: {
              id: { type: "STRING" },
              label: { type: "STRING" },
              allergies: { type: "ARRAY", items: { type: "STRING" } },
              dislikes: { type: "ARRAY", items: { type: "STRING" } },
              likes: { type: "ARRAY", items: { type: "STRING" } },
              notes: { type: "ARRAY", items: { type: "STRING" } },
              unsafeDishIds: { type: "ARRAY", items: { type: "INTEGER" } },
              spice: { type: "STRING" },
              dietary: { type: "ARRAY", items: { type: "STRING" } },
            },
          },
        },
        addSharedPrefs: {
          type: "ARRAY",
          items: { type: "STRING" },
        },
        budgetLimit: { type: "NUMBER", nullable: true },
      },
    },
    quickChips: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    clientAction: {
      type: "OBJECT",
      required: ["type"],
      properties: {
        type: { type: "STRING" },
        route: { type: "STRING" },
        items: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            required: ["mealId", "portionIdx", "quantity", "guestId"],
            properties: {
              mealId: { type: "INTEGER" },
              portionIdx: { type: "INTEGER" },
              quantity: { type: "INTEGER" },
              guestId: { type: "STRING" },
            },
          },
        },
      },
    },
  },
};

function tryParseAssistantJson(candidate: string): LLMJsonOutput | null {
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed.reply === "string" && parsed.reply.trim().length > 0) {
      return parsed as LLMJsonOutput;
    }
    return null;
  } catch {
    return null;
  }
}

export function extractJsonObject(raw: string): LLMJsonOutput | null {
  if (!raw) return null;
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const cleaned = withoutThink
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  const direct = tryParseAssistantJson(cleaned.slice(firstBrace, lastBrace + 1));
  if (direct) return direct;

  for (let end = lastBrace; end >= 0; end--) {
    if (cleaned[end] !== "}") continue;
    for (let start = end - 1; start >= 0; start--) {
      if (cleaned[start] !== "{") continue;
      const parsed = tryParseAssistantJson(cleaned.slice(start, end + 1));
      if (parsed) return parsed;
    }
  }

  return null;
}

function matchMentionedItemIds(
  text: string,
  catalogTitles: { id: number; title: string }[] = []
): number[] {
  if (!text || catalogTitles.length === 0) return [];
  const lower = text.toLowerCase();
  const sorted = [...catalogTitles].sort((a, b) => b.title.length - a.title.length);
  const matched: number[] = [];

  for (const item of sorted) {
    const titleLower = item.title.toLowerCase();
    const baseName = titleLower.replace(/\s*\([^)]*\)\s*/g, "").trim();
    if (lower.includes(titleLower) || (baseName.length >= 4 && lower.includes(baseName))) {
      if (!matched.includes(item.id)) {
        matched.push(item.id);
      }
    }
  }
  return matched.slice(0, 4);
}

export function rescuePlainTextOutput(
  raw: string,
  catalogTitles: { id: number; title: string }[] = []
): LLMJsonOutput | null {
  if (!raw) return null;
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const cleaned = withoutThink
    .replace(/^```(?:json|markdown|text)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (cleaned.length < 12) return null;
  if (cleaned.startsWith("{") && !tryParseAssistantJson(cleaned)) {
    return null;
  }

  const suggestedItemIds = matchMentionedItemIds(cleaned, catalogTitles);
  return {
    reply: cleaned,
    suggestedItemIds: suggestedItemIds.length > 0 ? suggestedItemIds : undefined,
  };
}

interface HttpPostResult {
  status: number;
  ok: boolean;
  bodyText: string;
  timings: string;
}

function postJsonOverIPv4Once(
  urlStr: string,
  headers: Record<string, string>,
  payloadObj: unknown,
  timeoutMs: number,
  useFreshSocket: boolean
): Promise<HttpPostResult & { hadFirstByte: boolean }> {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(urlStr);
    const bodyBuffer = Buffer.from(JSON.stringify(payloadObj), "utf8");

    const t0 = Date.now();
    let tLookup = 0;
    let tConnect = 0;
    let tTls = 0;
    let tFirstByte = 0;
    let settled = false;

    const formatPhase = () =>
      `lookup=${tLookup || "-"}ms tcp=${tConnect || "-"}ms tls=${tTls || "-"}ms ttfb=${
        tFirstByte || "-"
      }ms total=${Date.now() - t0}ms`;

    const req = https.request(
      {
        protocol: parsedUrl.protocol,
        hostname: parsedUrl.hostname,
        port: parsedUrl.port ? Number(parsedUrl.port) : 443,
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method: "POST",
        family: 4,
        agent: useFreshSocket ? false : ipv4HttpsAgent,
        headers: {
          ...headers,
          "Content-Length": String(bodyBuffer.byteLength),
        },
      },
      (res) => {
        tFirstByte = Date.now() - t0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        res.on("end", () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          const bodyText = Buffer.concat(chunks).toString("utf8");
          const status = res.statusCode || 0;
          resolve({
            status,
            ok: status >= 200 && status < 300,
            bodyText,
            timings: formatPhase(),
            hadFirstByte: true,
          });
        });
        res.on("error", (err) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(Object.assign(new Error(`${err.message} [${formatPhase()}]`), { hadFirstByte: true }));
        });
      }
    );

    req.on("socket", (socket) => {
      socket.once("lookup", () => {
        tLookup = Date.now() - t0;
      });
      socket.once("connect", () => {
        tConnect = Date.now() - t0;
      });
      socket.once("secureConnect", () => {
        tTls = Date.now() - t0;
      });
    });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      const errMsg = `Timeout after ${timeoutMs}ms [${formatPhase()}]`;
      req.destroy(new Error(errMsg));
      reject(Object.assign(new Error(errMsg), { hadFirstByte: tFirstByte > 0, isTimeout: true }));
    }, timeoutMs);

    req.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(Object.assign(new Error(`${err.message} [${formatPhase()}]`), { hadFirstByte: tFirstByte > 0 }));
    });

    req.write(bodyBuffer);
    req.end();
  });
}

async function postJsonOverIPv4(
  urlStr: string,
  headers: Record<string, string>,
  payloadObj: unknown,
  timeoutMs: number
): Promise<HttpPostResult> {
  if (process.env.AI_TEST_USE_FETCH === "1") {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const t0 = Date.now();
    return fetch(urlStr, {
      method: "POST",
      headers,
      body: JSON.stringify(payloadObj),
      signal: controller.signal,
    })
      .then(async (res) => ({
        status: res.status,
        ok: res.ok,
        bodyText: await res.text(),
        timings: `total=${Date.now() - t0}ms(fetch)`,
      }))
      .finally(() => clearTimeout(timer));
  }

  try {
    return await postJsonOverIPv4Once(urlStr, headers, payloadObj, timeoutMs, false);
  } catch (err: unknown) {
    const e = err as { message?: string; hadFirstByte?: boolean; isTimeout?: boolean };
    // Auto-recover if an idle keep-alive socket was closed by Google/Cloudflare between turns
    if (!e?.hadFirstByte && !e?.isTimeout && /hang up|ECONNRESET|EPIPE|socket/i.test(e?.message || "")) {
      return await postJsonOverIPv4Once(urlStr, headers, payloadObj, timeoutMs, true);
    }
    throw err;
  }
}

async function callGeminiFlash(
  apiKey: string,
  model: string,
  systemPrompt: string,
  conversationMessages: ProviderChatMessage[],
  catalogTitles: { id: number; title: string }[],
  timeoutMs = GEMINI_PRIMARY_TIMEOUT_MS
): Promise<{ data: LLMJsonOutput | null; providerUsed: string }> {
  try {
    const contents = conversationMessages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const isGemini3Or4 = /gemini-[34]/i.test(model);
    const isGemini25 = /gemini-2\.5/i.test(model);

    // Pure responseMimeType: "application/json" avoids Google's 5-12s cold nested responseSchema
    // grammar-compilation stall while still strictly guaranteeing valid JSON output.
    const generationConfig: Record<string, unknown> = {
      temperature: 0.45,
      maxOutputTokens: isGemini3Or4 ? 3072 : isGemini25 ? 2048 : 1500,
      responseMimeType: "application/json",
    };

    if (isGemini3Or4) {
      generationConfig.thinkingConfig = { thinkingLevel: "low" };
    } else if (isGemini25) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    const res = await postJsonOverIPv4(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig,
      },
      timeoutMs
    );

    if (!res.ok) {
      console.warn(
        `[AIProvider] Gemini (${model}) HTTP ${res.status} (${res.timings}): ${res.bodyText.slice(0, 280)}`
      );
      return { data: null, providerUsed: "offline-fallback" };
    }

    console.info(`[AIProvider] Gemini (${model}) OK (${res.timings})`);
    const json = JSON.parse(res.bodyText);
    const rawParts: Array<{ text?: string; thought?: boolean }> = Array.isArray(
      json?.candidates?.[0]?.content?.parts
    )
      ? json.candidates[0].content.parts
      : [];

    // Skip internal chain-of-thought (`thought: true`) parts emitted by Gemini 2.5 / 3 / 4 models
    const nonThoughtText = rawParts
      .filter((p) => !p?.thought && typeof p?.text === "string")
      .map((p) => p.text!)
      .join("\n")
      .trim();
    const fallbackPartText =
      rawParts.length > 0 && typeof rawParts[rawParts.length - 1]?.text === "string"
        ? rawParts[rawParts.length - 1].text!
        : "";
    const text = nonThoughtText || fallbackPartText;

    const parsed = extractJsonObject(text) || rescuePlainTextOutput(text, catalogTitles);
    if (parsed) {
      return { data: parsed, providerUsed: `gemini:${model}` };
    }
    console.warn(`[AIProvider] Gemini (${model}) returned unparseable output:`, text.slice(0, 200));
    return { data: null, providerUsed: "offline-fallback" };
  } catch (err) {
    console.warn(`[AIProvider] Gemini (${model}) failed/timed out:`, err instanceof Error ? err.message : err);
    return { data: null, providerUsed: "offline-fallback" };
  }
}

export async function callConfiguredLLM(
  systemPrompt: string,
  conversationMessages: ProviderChatMessage[],
  catalogTitles: { id: number; title: string }[] = []
): Promise<{ data: LLMJsonOutput | null; providerUsed: string }> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    console.warn("[AIProvider] GEMINI_API_KEY is not configured.");
    return { data: null, providerUsed: "offline-fallback" };
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.5-flash-lite";
  const geminiChain = Array.from(new Set([primaryModel, fallbackModel].filter(Boolean)));

  for (let i = 0; i < geminiChain.length; i++) {
    const candidateModel = geminiChain[i];
    const candidateTimeout = i === 0 ? GEMINI_PRIMARY_TIMEOUT_MS : GEMINI_FALLBACK_TIMEOUT_MS;
    const attempt = await callGeminiFlash(
      geminiKey,
      candidateModel,
      systemPrompt,
      conversationMessages,
      catalogTitles,
      candidateTimeout
    );
    if (attempt.data) return attempt;
  }

  return { data: null, providerUsed: "offline-fallback" };
}
