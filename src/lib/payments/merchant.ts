// Chooses which PayHere merchant account receives a restaurant's payments.
//
// Today Q MENU uses ONE platform-level merchant account for every restaurant
// (decided by the team in December 2026). Every payment attempt records the
// MerchantID that signed it, and notifications are verified with the secret of
// that same merchant. To give restaurants their own PayHere accounts later,
// add a table of per-restaurant credentials (secret encrypted at rest) and
// change only these two functions: no payment records need to change.
import { platformMerchant, type PayHereMerchant } from './payhere';

export async function merchantForRestaurant(restaurantId: string): Promise<PayHereMerchant | null> {
  void restaurantId; // reserved for per-restaurant merchant accounts
  return platformMerchant();
}

/** The merchant whose secret must verify a notification for this merchant ID. */
export async function merchantById(merchantId: string): Promise<PayHereMerchant | null> {
  const platform = platformMerchant();
  return platform && platform.merchantId === merchantId ? platform : null;
}
