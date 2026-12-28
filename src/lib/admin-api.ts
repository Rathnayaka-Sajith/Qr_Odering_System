import type { AvailabilityStatus, TableStatus as PrismaTableStatus } from '@/generated/prisma/enums';
import type { AdminMenuItem, RestaurantTable, TableStatus } from '@/lib/admin-data';

export const DEFAULT_TABLE_SEATS = 4;
export const DEFAULT_TABLE_SHAPE = 'Square';
export const DEFAULT_TABLE_LOCATION = 'Main Hall';
export const DEFAULT_MENU_CATEGORY = 'Main Course';

/** Maps a Prisma `TableStatus` enum value to the lowercase admin UI status. */
export function mapPrismaTableStatus(status: PrismaTableStatus): TableStatus {
  switch (status) {
    case 'OCCUPIED':
      return 'occupied';
    case 'RESERVED':
      return 'reserved';
    case 'AVAILABLE':
    default:
      return 'available';
  }
}

/** Maps an admin UI table status string to the corresponding Prisma `TableStatus` enum. */
export function mapUiTableStatus(status?: string): PrismaTableStatus {
  switch ((status || '').toLowerCase()) {
    case 'occupied':
      return 'OCCUPIED';
    case 'reserved':
      return 'RESERVED';
    case 'inactive':
      return 'INACTIVE';
    case 'available':
    default:
      return 'AVAILABLE';
  }
}

/** Infers a table card icon key from the table's dining zone/location label. */
export function inferTypeIcon(location: string): RestaurantTable['typeIcon'] {
  const loc = location.toLowerCase();
  if (loc.includes('patio') || loc.includes('outdoor')) return 'umbrella';
  if (loc.includes('bar')) return 'glass';
  if (loc.includes('lounge') || loc.includes('booth')) return 'sofa';
  if (loc.includes('private') || loc.includes('vip')) return 'door';
  return 'utensils';
}

/** Transforms a database `RestaurantTable` record into the admin UI `RestaurantTable` shape. */
export function mapDbTableToUi(t: {
  TableID: string;
  TableNumber: number;
  QRCodeString: string;
  Status: PrismaTableStatus;
  Seats: number;
  Shape: string;
  Location: string;
}): RestaurantTable {
  return {
    id: t.TableID,
    name: `Table ${t.TableNumber}`,
    typeIcon: inferTypeIcon(t.Location),
    seats: t.Seats,
    shape: t.Shape,
    status: mapPrismaTableStatus(t.Status),
    location: t.Location,
    subLocation: '',
    paymentStatus: 'Pay-At-Table: Enabled',
    qrCodeUrl: t.QRCodeString,
    qrCodeLabel: 'ORDER & PAY',
  };
}

/** Transforms a database `MenuItem` record into the admin UI `AdminMenuItem` shape. */
export function mapDbMenuToUi(m: {
  ItemID: string;
  Name: string;
  Description: string | null;
  Price: { toString(): string } | number;
  AvailabilityStatus: AvailabilityStatus;
  Category: string;
  ImageURL: string | null;
}): AdminMenuItem {
  return {
    id: m.ItemID,
    name: m.Name,
    description: m.Description || '',
    category: m.Category || DEFAULT_MENU_CATEGORY,
    price: Number(m.Price),
    image: m.ImageURL || '',
    soldOut: m.AvailabilityStatus === 'SOLD_OUT',
  };
}

/** Extracts a positive integer table number from a table name (e.g. `"Table 12"` -> `12`). */
export function parseTableNumber(name?: string): number | null {
  if (!name) return null;
  const match = name.match(/\d+/);
  if (!match) return null;
  const num = parseInt(match[0], 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}
