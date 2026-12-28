import type { AdminMenuItem, RestaurantTable } from '@/lib/admin-data';
import type { AdminOrder, OrderStatus } from '@/lib/admin-orders';

/** Parses a JSON response and throws an Error with the server's message on failure. */
async function readJson<T>(res: Response, fallbackError: string): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' && data.error ? data.error : fallbackError);
  }
  return data as T;
}

/** Fetches all restaurant tables for the current admin. */
export async function fetchAdminTables(): Promise<RestaurantTable[]> {
  const res = await fetch('/api/admin/tables');
  const data = await readJson<{ tables?: RestaurantTable[] }>(res, 'Could not load tables.');
  if (!Array.isArray(data.tables)) throw new Error('Invalid tables response.');
  return data.tables;
}

/** Creates or updates a restaurant table and returns the saved record. */
export async function saveAdminTable(
  tableId: string | undefined,
  payload: Partial<RestaurantTable>
): Promise<RestaurantTable> {
  const url = tableId ? `/api/admin/tables/${tableId}` : '/api/admin/tables';
  const method = tableId ? 'PATCH' : 'POST';
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJson<{ table: RestaurantTable }>(
    res,
    tableId ? 'Failed to update table.' : 'Failed to create table.'
  );
  return data.table;
}

/** Fetches all menu items for the current admin's restaurant. */
export async function fetchAdminMenuItems(): Promise<AdminMenuItem[]> {
  const res = await fetch('/api/admin/menu');
  const data = await readJson<{ items?: AdminMenuItem[] }>(res, 'Could not load menu items.');
  if (!Array.isArray(data.items)) throw new Error('Invalid menu response.');
  return data.items;
}

/** Creates or updates a menu item and returns the saved record. */
export async function saveAdminMenuItem(
  itemId: string | undefined,
  payload: Partial<AdminMenuItem>
): Promise<AdminMenuItem> {
  const url = itemId ? `/api/admin/menu/${itemId}` : '/api/admin/menu';
  const method = itemId ? 'PATCH' : 'POST';
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await readJson<{ item: AdminMenuItem }>(
    res,
    itemId ? 'Failed to update menu item.' : 'Failed to create menu item.'
  );
  return data.item;
}

/** Deletes a menu item by ID. */
export async function deleteAdminMenuItem(itemId: string): Promise<void> {
  const res = await fetch(`/api/admin/menu/${itemId}`, { method: 'DELETE' });
  await readJson<{ deleted?: boolean }>(res, 'Failed to delete menu item.');
}

/** Toggles the `soldOut` flag on a menu item. */
export async function toggleAdminMenuItemSoldOut(itemId: string, soldOut: boolean): Promise<void> {
  const res = await fetch(`/api/admin/menu/${itemId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ soldOut }),
  });
  await readJson<{ item: AdminMenuItem }>(res, 'Failed to update item availability.');
}

/** Fetches all orders for the current admin's restaurant. */
export async function fetchAdminOrders(signal?: AbortSignal): Promise<AdminOrder[]> {
  const res = await fetch('/api/admin/orders', { signal });
  const data = await readJson<{ orders?: AdminOrder[] }>(res, 'Could not load orders. Try refreshing.');
  if (!Array.isArray(data.orders)) throw new Error('The orders response was invalid.');
  return data.orders;
}

/** Advances an order item's kitchen status and returns the new status. */
export async function advanceAdminOrderItem(id: string, status: OrderStatus): Promise<OrderStatus> {
  const res = await fetch('/api/admin/orders', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, status }),
  });
  const data = await readJson<{ status: OrderStatus }>(res, 'Could not update the item.');
  return data.status;
}

/** Marks a cash order's bill as paid. */
export async function markAdminOrderCashPaid(orderId: string): Promise<void> {
  const res = await fetch('/api/admin/orders', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'mark-cash-paid', id: orderId }),
  });
  await readJson<{ status: string }>(res, 'Could not record the cash payment.');
}

/** Fetches the current admin's profile. */
export async function fetchAdminProfile(): Promise<{ name: string; email: string }> {
  const res = await fetch('/api/admin/profile');
  const data = await readJson<{ profile?: { name: string; email: string } }>(res, 'Profile unavailable.');
  if (!data.profile) throw new Error('Profile unavailable.');
  return data.profile;
}

/** Updates the current admin's name and email. */
export async function updateAdminProfileInfo(name: string, email: string): Promise<void> {
  const res = await fetch('/api/admin/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email }),
  });
  await readJson<{ updated?: boolean }>(res, 'Failed to update profile.');
}

/** Updates the current admin's password. */
export async function updateAdminPassword(currentPassword: string, newPassword: string): Promise<void> {
  const res = await fetch('/api/admin/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  await readJson<{ updated?: boolean }>(res, 'Failed to update password.');
}

/** Fetches daily order volume points between `start` and `end` (`YYYY-MM-DD`). */
export async function fetchAdminOrderAnalysis(
  start: string,
  end: string,
  signal?: AbortSignal
): Promise<{ date: number; orders: number }[]> {
  const params = new URLSearchParams({ start, end });
  const res = await fetch(`/api/admin/analysis?${params.toString()}`, { signal });
  const data = await readJson<{ series?: { date: number; orders: number }[] }>(
    res,
    'Could not load order analytics.'
  );
  return Array.isArray(data.series) ? data.series : [];
}
