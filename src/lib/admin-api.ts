import type { AvailabilityStatus, TableStatus as PrismaTableStatus } from '@/generated/prisma/enums';
import type { AdminMenuItem, RestaurantTable, TableStatus } from '@/lib/admin-mock-data';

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

export function inferTypeIcon(location: string): RestaurantTable['typeIcon'] {
  const loc = location.toLowerCase();
  if (loc.includes('patio') || loc.includes('outdoor')) return 'umbrella';
  if (loc.includes('bar')) return 'glass';
  if (loc.includes('lounge') || loc.includes('booth')) return 'sofa';
  if (loc.includes('private') || loc.includes('vip')) return 'door';
  return 'utensils';
}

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
    category: m.Category || 'Main Course',
    price: Number(m.Price),
    image: m.ImageURL || '',
    soldOut: m.AvailabilityStatus === 'SOLD_OUT',
  };
}

export function parseTableNumber(name?: string): number | null {
  if (!name) return null;
  const match = name.match(/\d+/);
  if (!match) return null;
  const num = parseInt(match[0], 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}
