export type SyncItemType = 'NEW' | 'UPDATED' | 'EXISTING';

export interface SyncMenuItem {
  id: string;
  type: SyncItemType;
  rawPosName?: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  description: string;
  oldDescription?: string;
  image?: string;
  verified: boolean;
  rejected?: boolean;
  confidence?: number; // 0-100
  posCode?: string;
  changeNote?: string;
}

export const syncCategories = [
  'All',
  'Main Course',
  'Appetizers',
  'BBQ & Grill',
  'Combos',
  'Desserts',
  'Starters',
  'Beverages',
];
