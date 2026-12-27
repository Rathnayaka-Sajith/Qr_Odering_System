// Types
export type TableStatus = 'available' | 'occupied' | 'reserved';

export interface RestaurantTable {
  id: string;
  name: string;
  typeIcon: 'umbrella' | 'utensils' | 'sofa' | 'glass' | 'door';
  seats: number;
  shape: string;
  status: TableStatus;
  statusDetail?: string;
  location: string;
  subLocation: string;
  server?: string;
  checkDetails?: string;
  turnTime?: string;
  partyName?: string;
  extraInfo?: string;
  paymentStatus: string;
  qrCodeUrl: string;
  qrCodeLabel: string;
}

export interface AdminMenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  image: string;
  soldOut: boolean;
  variants?: { name: string; price: number }[];
  modifiers?: string[];
}

export const dbFields = [
  { field: 'Item Name', required: true },
  { field: 'Price', required: true },
  { field: 'Category', required: true },
  { field: 'Description', required: false },
  { field: 'Status', required: false }
];
