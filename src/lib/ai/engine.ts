import { MenuItem } from "@/lib/data";
import { validateAndSyncClientAction } from "./action-validator";
import { getLiveMenuCatalog } from "./catalog";
import { AI_DEFAULTS, AI_LIMITS, BILLING_CONFIG } from "./config";
import {
  buildGuestCartAlerts,
  checkInputGuardrail,
  computeVerifiedBill,
  findDishAllergyConflict,
  findDishDislikeMatch,
  isPortionDietarySafe,
} from "./guardrails";
import { buildFallbackQuickChips, buildWaiterSystemPrompt, resolveFocusedDish } from "./prompt";
import { callConfiguredLLM, ProviderChatMessage } from "./provider";
import { loadAuthoritativeSession, persistTurnInBackground } from "./session-store";
import {
  AssistantAction,
  AssistantCartItem,
  AssistantClientContext,
  AssistantHistoryMessage,
  AssistantResponsePayload,
  DEFAULT_TABLE_MEMORY,
  GuestProfile,
  MemoryPatch,
  TableAIMemory,
  applyMemoryPatch,
  normalizeTableMemory,
} from "./types";

export {
  buildGuestCartAlerts,
  buildWaiterSystemPrompt,
  checkInputGuardrail,
  computeVerifiedBill,
  findDishAllergyConflict,
  findDishDislikeMatch,
  isPortionDietarySafe,
  resolveFocusedDish,
};

export type {
  AssistantAction,
  AssistantCartItem,
  AssistantClientContext,
  AssistantHistoryMessage,
  AssistantResponsePayload,
  GuestProfile,
  MemoryPatch,
  TableAIMemory,
};

const OTHER_DINER_MENTION_RE =
  /\b(friend|fried|partner|wife|husband|brother|sister|mom|dad|family|both\s+of\s+us|share|guest\s*2|g2)\b/i;

const INGREDIENT_INQUIRY_RE =
  /\b(?:does|is|do|are|what)\b.*\b(?:contain|contains|made\s+with|include|includes|ingredients?)\b/i;

function buildConversationMessages(
  history: AssistantHistoryMessage[],
  normalizedMessage: string
): ProviderChatMessage[] {
  const priorHistory = history.filter((entry, index) => {
    const isDuplicateLastUser =
      index === history.length - 1 &&
      entry.role === "user" &&
      entry.text.trim() === normalizedMessage;
    return !isDuplicateLastUser;
  });

  const rawTurns: ProviderChatMessage[] = [
    ...priorHistory.slice(-AI_LIMITS.maxPromptHistoryTurns).map((entry) => ({
      role: (entry.role === "ai" ? "assistant" : "user") as "user" | "assistant",
      content: entry.text,
    })),
    { role: "user", content: normalizedMessage },
  ];

  // Gemini expects the first message to be from the user and roles to alternate.
  const messages: ProviderChatMessage[] = [];
  for (const turn of rawTurns) {
    if (messages.length === 0 && turn.role === "assistant") continue;
    const previous = messages[messages.length - 1];
    if (previous && previous.role === turn.role) {
      previous.content = `${previous.content}\n${turn.content}`;
    } else {
      messages.push({ ...turn });
    }
  }

  return messages;
}

/**
 * Runs the end-to-end waiter pipeline: input shield, session/catalog load,
 * Gemini call, safety/action validation, and background persistence.
 */
export async function generateVerifiedAssistantResponse(
  message: string,
  history: AssistantHistoryMessage[] = [],
  context: AssistantClientContext = {}
): Promise<AssistantResponsePayload> {
  const sessionId = context.sessionId || AI_DEFAULTS.sessionId;
  const activeGuestId = context.guestId || AI_DEFAULTS.primaryGuestId;
  const normalizedMessage = message.trim();

  // Step 1: Block prompt injection and unrelated requests before calling Gemini.
  const guard = checkInputGuardrail(normalizedMessage, context.tableNumber);
  if (guard.blocked) {
    const fallbackMemory = normalizeTableMemory(context.sessionMemory || DEFAULT_TABLE_MEMORY);
    return {
      reply: guard.reply!,
      suggestions: undefined,
      updatedMemory: fallbackMemory,
      updatedSessionMemory: fallbackMemory,
      adaptiveQuickChips: buildFallbackQuickChips(context, fallbackMemory),
      provider: "guardrail-shield",
    };
  }

  // Step 2: Load saved table memory and chat history from Supabase.
  const authSession = await loadAuthoritativeSession(sessionId);
  let workingMemory = authSession.memory;

  // Step 3: Load live menu items and stock status.
  const catalog = await getLiveMenuCatalog(context.restaurantId || AI_DEFAULTS.restaurantId);
  const catalogItems = catalog.availableItems;

  // Step 4: Prepare verified bill numbers, cart warnings, and focused dish.
  const bill = computeVerifiedBill(context.cart || [], context.tipPercent ?? BILLING_CONFIG.defaultTipPercent);
  const cartAlerts = buildGuestCartAlerts(context.cart || [], workingMemory.guests, catalogItems);
  const focusedDish = resolveFocusedDish(normalizedMessage, context, catalogItems, workingMemory);

  const effectiveHistory: AssistantHistoryMessage[] =
    authSession.messages.length > 0
      ? authSession.messages.map((entry) => ({ role: entry.role, text: entry.text }))
      : history;
  const conversationMessages = buildConversationMessages(effectiveHistory, normalizedMessage);

  // Step 5: Ask Gemini for both the reply and the incremental memory patch.
  const systemPrompt = buildWaiterSystemPrompt(
    context,
    activeGuestId,
    focusedDish,
    bill,
    workingMemory,
    cartAlerts,
    catalog
  );
  const catalogTitles = catalogItems.map((item) => ({ id: item.id, title: item.title }));
  const llmResult = await callConfiguredLLM(systemPrompt, conversationMessages, catalogTitles);

  if (!llmResult.data) {
    return {
      reply:
        "Apologies—our dining room line was busy for just a moment! Please send that message once more so I can take proper care of your request.",
      suggestions: undefined,
      focusedDishTitle: focusedDish?.title || null,
      updatedMemory: workingMemory,
      updatedSessionMemory: workingMemory,
      adaptiveQuickChips: buildFallbackQuickChips(context, workingMemory),
      provider: "transient-retry",
    };
  }

  const rawOutput = llmResult.data;
  const providerUsed = llmResult.providerUsed;

  if (rawOutput.memoryPatch) {
    workingMemory = applyMemoryPatch(workingMemory, rawOutput.memoryPatch);
  }

  // Step 6: Validate suggestion cards and cart actions, then save in the background.
  const adaptiveQuickChips =
    Array.isArray(rawOutput.quickChips) && rawOutput.quickChips.length > 0
      ? rawOutput.quickChips
          .filter((chip): chip is string => typeof chip === "string" && chip.trim().length > 0)
          .slice(0, AI_LIMITS.maxQuickChips)
      : buildFallbackQuickChips(context, workingMemory);

  if (rawOutput.isOutOfScope) {
    const outReply =
      rawOutput.reply ||
      `I'm your waiter here at ${AI_DEFAULTS.restaurantName} for Table ${
        context.tableNumber || AI_DEFAULTS.tableNumber
      }—I'd love to help with our menu, allergies, portions, and checkout!`;
    persistTurnInBackground(sessionId, activeGuestId, normalizedMessage, outReply, undefined, workingMemory);
    return {
      reply: outReply,
      suggestions: undefined,
      focusedDishTitle: focusedDish?.title || null,
      updatedMemory: workingMemory,
      updatedSessionMemory: workingMemory,
      adaptiveQuickChips,
      provider: providerUsed,
    };
  }

  const rawIds = Array.isArray(rawOutput.suggestedItemIds) ? rawOutput.suggestedItemIds : [];
  const hydratedItems = Array.from(
    new Map(
      rawIds
        .map((id) => catalogItems.find((item) => item.id === Number(id)))
        .filter((item): item is MenuItem => Boolean(item))
        .map((item) => [item.id, item])
    ).values()
  );

  const mentionsOtherDiner = OTHER_DINER_MENTION_RE.test(normalizedMessage);
  const isIngredientInquiry = INGREDIENT_INQUIRY_RE.test(normalizedMessage);
  const activeGuest = workingMemory.guests.find((guest) => guest.id === activeGuestId) || workingMemory.guests[0];
  let finalSuggestions = hydratedItems;

  const activeAllergies = activeGuest?.allergies || [];
  const activeDislikes = activeGuest?.dislikes || [];
  const activeUnsafeIds = activeGuest?.unsafeDishIds || [];
  const activeDietary = activeGuest?.dietary || [];

  if (
    !mentionsOtherDiner &&
    !isIngredientInquiry &&
    activeGuest &&
    (activeAllergies.length > 0 ||
      activeUnsafeIds.length > 0 ||
      activeDislikes.length > 0 ||
      activeDietary.length > 0)
  ) {
    finalSuggestions = hydratedItems.filter(
      (item) =>
        !findDishAllergyConflict(item, activeAllergies, item.title, activeUnsafeIds) &&
        !findDishDislikeMatch(item, activeDislikes, item.title) &&
        item.portions.some((portion) => isPortionDietarySafe(item, portion.name, activeDietary))
    );
  }
  finalSuggestions = finalSuggestions.slice(0, AI_LIMITS.maxSuggestions);

  const { action: validatedAction, syncedReply, heldPendingOrder } = validateAndSyncClientAction(
    rawOutput.clientAction,
    rawOutput.reply,
    catalog,
    workingMemory.guests,
    activeGuestId
  );

  const finalMemory: TableAIMemory = {
    ...workingMemory,
    pendingOrder: heldPendingOrder
      ? heldPendingOrder
      : validatedAction?.type === "ADD_TO_CART"
        ? null
        : workingMemory.pendingOrder,
    lastSuggestedIds:
      finalSuggestions.length > 0
        ? finalSuggestions.map((item) => item.id)
        : workingMemory.lastSuggestedIds,
  };

  persistTurnInBackground(
    sessionId,
    activeGuestId,
    normalizedMessage,
    syncedReply,
    finalSuggestions.length > 0 ? finalSuggestions : undefined,
    finalMemory
  );

  return {
    reply: syncedReply,
    suggestions: finalSuggestions.length > 0 ? finalSuggestions : undefined,
    clientAction: validatedAction,
    focusedDishTitle: focusedDish?.title || null,
    updatedMemory: finalMemory,
    updatedSessionMemory: finalMemory,
    adaptiveQuickChips,
    provider: providerUsed,
  };
}
