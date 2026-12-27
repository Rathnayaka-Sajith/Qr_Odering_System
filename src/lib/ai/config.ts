/**
 * Shared configuration values and limits for the AI dining assistant.
 */

export const AI_DEFAULTS = {
  sessionId: process.env.DEFAULT_SESSION_ID || "ORD-7548214",
  restaurantId: process.env.DEFAULT_RESTAURANT_ID || "le-bistro",
  restaurantName: process.env.RESTAURANT_NAME || "Colombo Bistro",
  tableNumber: 12,
  primaryGuestId: "g1",
  primaryGuestLabel: "Guest 1",
  secondaryGuestId: "g2",
  secondaryGuestLabel: "Guest 2",
} as const;

export const BILLING_CONFIG = {
  taxRate: 0.1,
  defaultTipPercent: 7,
  promoThreshold: 1500,
  promoDiscount: 500,
} as const;

export const MENU_DISH_IDS = {
  KOTTU_ROTI: 1,
  HOPPERS: 2,
  KIRIBATH: 3,
  LAMPRAIS: 4,
  STRING_HOPPERS: 5,
  WATALAPPAM: 6,
  POL_SAMBOL: 7,
  CHICKEN_CURRY: 8,
  DHAL_CURRY: 9,
  PARIPPU_VADA: 10,
  FISH_CURRY: 11,
  RICE_AND_CURRY: 12,
} as const;

export const PLAIN_BASE_DISH_IDS = new Set<number>([
  MENU_DISH_IDS.HOPPERS,
  MENU_DISH_IDS.KIRIBATH,
  MENU_DISH_IDS.STRING_HOPPERS,
]);

export const CURRY_SIDE_DISH_IDS = new Set<number>([
  MENU_DISH_IDS.POL_SAMBOL,
  MENU_DISH_IDS.CHICKEN_CURRY,
  MENU_DISH_IDS.DHAL_CURRY,
  MENU_DISH_IDS.FISH_CURRY,
]);

export const AI_LIMITS = {
  maxMessageLength: 500,
  maxSessionIdLength: 64,
  maxGuestIdLength: 64,
  maxHistoryTurns: 16,
  maxPromptHistoryTurns: 14,
  maxMemoryMessages: 40,
  maxSuggestions: 4,
  maxQuickChips: 4,
  maxWaiterNotes: 25,
  maxPartySize: 20,
  maxCartItemQuantity: 10,
  rateLimitWindowMs: 60_000,
  rateLimitMaxRequests: 25,
  catalogTtlMs: 60_000,
  catalogDbTimeoutMs: 6_000,
  sessionDbTimeoutMs: 5_000,
} as const;

export const GEMINI_CONFIG = {
  defaultPrimaryModel: "gemini-4-hydrogen",
  defaultFallbackModel: "gemini-3.5-flash-lite",
  primaryTimeoutMs: 12_000,
  fallbackTimeoutMs: 10_000,
  temperature: 0.45,
  maxOutputTokensGen34: 3072,
  maxOutputTokensGen25: 2048,
  maxOutputTokensDefault: 1500,
  maxSockets: 12,
} as const;

export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label = "Operation"
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${timeoutMs}ms`)),
      timeoutMs
    );

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}
