/**
 * Centralized configuration constants and pure utility helpers for the
 * customer QR ordering module.
 */

export const DEFAULT_SUPABASE_URL = "https://lambfeiqtmkkpkzqniub.supabase.co";

/** Supabase Storage bucket identifiers used by the customer module. */
export const STORAGE_BUCKETS = {
  BANNERS: "banners",
  MENU_IMAGES: "menu-images",
} as const;

export const DEFAULT_RESTAURANT_ID = "le-bistro";
export const DEFAULT_RESTAURANT_NAME = "Colombo Bistro";
export const DEFAULT_QR_BASE_URL = "https://qmenu.lk";
export const DEFAULT_FALLBACK_IMAGE = "/restaurant-logo.png";
export const WELCOME_BACKGROUND_IMAGE_URL =
  "https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=1000&auto=format&fit=crop";

/** Shared cart, guest, and order validation limits. */
export const CART_LIMITS = {
  MIN_QUANTITY: 1,
  MAX_QUANTITY: 50,
  MAX_ORDER_ITEMS: 50,
  MAX_GUEST_NAME_LENGTH: 60,
  MAX_NAME_INPUT_LENGTH: 40,
  MIN_GUEST_TOKEN_LENGTH: 8,
  MAX_GUEST_TOKEN_LENGTH: 200,
  MAX_RESTAURANT_ID_LENGTH: 64,
  MAX_QR_TOKEN_LENGTH: 128,
  MAX_SEARCH_LENGTH: 100,
  MAX_ORDER_TOTAL: 99_999_999.99,
  MAX_INT32: 2_147_483_647,
} as const;

/** Preset tip percentages shown during checkout. */
export const TIP_OPTIONS = [0, 5, 7, 10, 15] as const;
export const DEFAULT_TIP_PERCENT = 7;
export const MAX_TIP_PERCENT = 30;

/** Loyalty points calculation constants for order status prompts. */
export const LOYALTY_CONFIG = {
  MIN_POINTS: 10,
  FALLBACK_POINTS: 25,
  CURRENCY_PER_POINT: 10,
} as const;

/** Polling and auto-refresh intervals in milliseconds. */
export const POLL_INTERVALS_MS = {
  GREETING_CLOCK: 60_000,
  MENU_CART_BADGE: 8_000,
  SHARED_CART: 4_000,
  CHECKOUT_CART: 5_000,
  ORDER_STATUS: 5_000,
  CAROUSEL_AUTO_ADVANCE: 4_000,
  CAROUSEL_RESUME_DELAY: 4_000,
} as const;

/** Animation and redirect delays in milliseconds. */
export const ANIMATION_TIMINGS_MS = {
  WELCOME_FADE_OUT: 2_400,
  WELCOME_REDIRECT: 2_900,
  MODAL_CLOSE: 280,
  AI_MODAL_CLOSE: 500,
  AUTH_REDIRECT: 2_000,
} as const;

export const SRI_LANKA_TIMEZONE = "Asia/Colombo";
export const SRI_LANKA_UTC_OFFSET_HOURS = 5.5;

/**
 * Returns the configured Supabase base URL without a trailing slash,
 * falling back to the project default when the env var is unset.
 */
export function getSupabaseBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(
    /\/+$/,
    ""
  );
}

/**
 * Builds the public Supabase Storage URL for an object inside a bucket.
 */
export function buildSupabasePublicObjectUrl(
  bucket: string,
  objectPath: string
): string {
  const normalizedPath = objectPath.replace(/^\/+/, "");
  return `${getSupabaseBaseUrl()}/storage/v1/object/public/${bucket}/${normalizedPath}`;
}

/**
 * Extracts the `t` QR verification token from a table QR URL string.
 * Returns `null` if the string is missing, malformed, or lacks a `t` param.
 */
export function extractQrToken(
  qrCodeString: string | null | undefined
): string | null {
  if (!qrCodeString) return null;
  try {
    return new URL(qrCodeString, DEFAULT_QR_BASE_URL).searchParams.get("t");
  } catch {
    return null;
  }
}

/**
 * Computes a time-of-day greeting for Sri Lanka Standard Time (`Asia/Colombo`),
 * falling back to a manual UTC+5:30 offset if `Intl` timezone formatting fails.
 */
export function getSriLankaGreeting(
  date: Date = new Date()
): "Good Morning" | "Good Afternoon" | "Good Evening" {
  let hour: number;
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: SRI_LANKA_TIMEZONE,
      hour: "numeric",
      hourCycle: "h23",
    });
    hour = parseInt(formatter.format(date), 10);
  } catch {
    const utcMs = date.getTime() + date.getTimezoneOffset() * 60_000;
    const slDate = new Date(utcMs + SRI_LANKA_UTC_OFFSET_HOURS * 3_600_000);
    hour = slDate.getHours();
  }

  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  return "Good Evening";
}

/**
 * Returns the `sessionStorage` key used to cache the active table for a restaurant.
 */
export function buildActiveTableStorageKey(restaurantId: string): string {
  return `qmenu_active_table_${restaurantId}`;
}

/**
 * Escapes SQL `LIKE` wildcard characters (`\`, `%`, `_`) so user input is
 * matched literally when paired with `ESCAPE '\'`.
 */
export function escapeSqlLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * Safely parses a `Response` body as JSON, returning `null` if the body is
 * empty or not valid JSON.
 */
export async function safeParseJson<T = Record<string, unknown>>(
  response: Response
): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}
