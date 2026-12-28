import type { EvaluatedOffer, NextOfferHint } from "@/lib/billing";
import { CART_LIMITS, safeParseJson } from "@/lib/customer-config";

const TOKEN_KEY = "qmenu_guest_token";
const NAME_KEY = "qmenu_guest_name";

export interface TableCartGroupItem {
  cartItemId: string;
  itemId: string;
  title: string;
  price: number;
  image: string;
  quantity: number;
  subtotal: number;
  availabilityStatus: string;
}

export interface TableCartGroup {
  customerId: string;
  guestName: string;
  isCurrentUser: boolean;
  items: TableCartGroupItem[];
  guestSubtotal: number;
}

export interface TableCartResponse {
  restaurantId: string;
  tableId: string;
  tableNumber: number;
  groupName: string;
  currentCustomerId: string | null;
  currentGuestName: string | null;
  groups: TableCartGroup[];
  totalItems: number;
  groupSubtotal: number;
  taxRate: number;
  eligibleOffer: EvaluatedOffer | null;
  nextOffer: NextOfferHint | null;
}

/**
 * Returns the browser's persistent guest token and display name, generating
 * and storing a new UUID token if none exists yet.
 */
export function getOrCreateGuestIdentity(): {
  guestToken: string;
  guestName: string;
} {
  if (typeof window === "undefined") {
    return { guestToken: "", guestName: "Guest" };
  }

  let guestToken = "";
  let guestName = "Guest";

  try {
    guestToken = localStorage.getItem(TOKEN_KEY) || "";
    if (!guestToken) {
      guestToken =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(TOKEN_KEY, guestToken);
    }
    guestName = localStorage.getItem(NAME_KEY) || "Guest";
  } catch {
    guestToken = `guest-${Date.now()}`;
  }

  return { guestToken, guestName };
}

/**
 * Updates the guest's display name locally and syncs it with `/api/customers/guest`.
 * Reports `synced: false` with an error message when the server update fails.
 */
export async function updateGuestDisplayName(
  displayName: string
): Promise<{ guestToken: string; displayName: string; synced: boolean; error?: string }> {
  const cleanName = displayName.trim().slice(0, CART_LIMITS.MAX_GUEST_NAME_LENGTH) || "Guest";
  const { guestToken } = getOrCreateGuestIdentity();

  try {
    localStorage.setItem(NAME_KEY, cleanName);
  } catch {
    // ignore storage errors
  }

  try {
    const res = await fetch("/api/customers/guest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestToken, displayName: cleanName }),
    });

    const data = await safeParseJson<{
      guestToken?: string;
      displayName?: string;
      error?: string;
    }>(res);

    if (res.ok && data) {
      try {
        if (data.guestToken) localStorage.setItem(TOKEN_KEY, data.guestToken);
        if (data.displayName) localStorage.setItem(NAME_KEY, data.displayName);
      } catch {
        // ignore storage errors
      }
      return {
        guestToken: data.guestToken || guestToken,
        displayName: data.displayName || cleanName,
        synced: true,
      };
    }

    return {
      guestToken,
      displayName: cleanName,
      synced: false,
      error: data?.error || "Could not save your name to the table session.",
    };
  } catch {
    return {
      guestToken,
      displayName: cleanName,
      synced: false,
      error: "Unable to reach the server to save your name.",
    };
  }
}
