// ─── Minimalist AI Menu Sync Data & Types ─────────────────────────────────────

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

export const initialSyncItems: SyncMenuItem[] = [
  // ── New Items (Need verification & image) ──────────────────────────────────
  {
    id: 'sync-new-1',
    type: 'NEW',
    rawPosName: 'CKNG BRST W/ SAUCE',
    name: 'Grilled Chicken Breast with Herb Sauce',
    category: 'Main Course',
    price: 850,
    description: 'Tender grilled chicken breast served with a rich house herb sauce and seasonal vegetables.',
    image: '', // Needs image!
    verified: false,
    confidence: 94,
    posCode: 'POS-8812',
  },
  {
    id: 'sync-new-2',
    type: 'NEW',
    rawPosName: 'SPCY PORK RIB 1/2',
    name: 'Spicy BBQ Pork Ribs (Half Rack)',
    category: 'BBQ & Grill',
    price: 1350,
    description: 'Slow-cooked pork ribs glazed with signature spicy BBQ sauce, served with crispy fries.',
    image: '', // Needs image!
    verified: false,
    confidence: 88,
    posCode: 'POS-8815',
  },
  {
    id: 'sync-new-3',
    type: 'NEW',
    rawPosName: 'SPCL RICE COMBO1',
    name: 'Chef Special Rice Combo',
    category: 'Combos',
    price: 950,
    description: 'Fragrant seasoned basmati rice served with devilled chicken, fried egg, and fresh salad.',
    image: '', // Needs image!
    verified: false,
    confidence: 82,
    posCode: 'POS-8820',
  },
  {
    id: 'sync-new-4',
    type: 'NEW',
    rawPosName: 'CHOC LAVA CKE',
    name: 'Warm Chocolate Lava Cake',
    category: 'Desserts',
    price: 450,
    description: 'Decadent molten dark chocolate cake served warm with a dusting of cocoa.',
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=200&h=200&fit=crop',
    verified: true,
    confidence: 96,
    posCode: 'POS-8824',
  },
  {
    id: 'sync-new-5',
    type: 'NEW',
    rawPosName: 'SOUP OF DAY CHKN',
    name: 'Cream of Chicken Soup',
    category: 'Starters',
    price: 420,
    description: 'Velvety cream soup prepared with shredded chicken, herbs, and garlic croutons.',
    image: '',
    verified: false,
    confidence: 79,
    posCode: 'POS-8831',
  },

  // ── Updated Items (Price or Description modified in POS) ────────────────────
  {
    id: 'sync-upd-1',
    type: 'UPDATED',
    rawPosName: 'HOT BUTTER CUTTLE',
    name: 'Hot Butter Cuttlefish',
    category: 'Appetizers',
    price: 1450,
    oldPrice: 1200,
    description: 'Crispy fried cuttlefish tossed in spicy butter sauce with spring onions.',
    image: 'https://images.unsplash.com/photo-1599487405702-3e33f38031d7?w=200&h=200&fit=crop',
    verified: false,
    changeNote: 'Price increased: Rs. 1,200 ➔ Rs. 1,450',
    posCode: 'POS-1002',
  },
  {
    id: 'sync-upd-2',
    type: 'UPDATED',
    rawPosName: 'CHKN RICE CURRY',
    name: 'Chicken Rice and Curry',
    category: 'Main Course',
    price: 850,
    oldPrice: 750,
    description: 'Traditional Sri Lankan rice and curry with slow-cooked chicken, dhal, and 3 seasonal curries.',
    oldDescription: 'Traditional Sri Lankan rice and curry with chicken.',
    image: 'https://images.unsplash.com/photo-1627308595229-7830f5c90683?w=200&h=200&fit=crop',
    verified: false,
    changeNote: 'Price updated & description enhanced',
    posCode: 'POS-1005',
  },
  {
    id: 'sync-upd-3',
    type: 'UPDATED',
    rawPosName: 'LION BEER CAN 500',
    name: 'Lion Lager (500ml)',
    category: 'Beverages',
    price: 350,
    oldPrice: 300,
    description: 'Chilled Lion Lager beer, 500ml can.',
    image: 'https://images.unsplash.com/photo-1608270191599-27042a9b7576?w=200&h=200&fit=crop',
    verified: true,
    changeNote: 'Price increased: Rs. 300 ➔ Rs. 350',
    posCode: 'POS-1007',
  },

  // ── Existing Items (In sync with POS) ───────────────────────────────────────
  {
    id: 'sync-ext-1',
    type: 'EXISTING',
    name: 'Vegetable Samosa',
    category: 'Appetizers',
    price: 350,
    description: 'Crispy pastry filled with spiced potatoes and peas.',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=200&h=200&fit=crop',
    verified: true,
    posCode: 'POS-1001',
  },
  {
    id: 'sync-ext-2',
    type: 'EXISTING',
    name: 'Spring Rolls',
    category: 'Appetizers',
    price: 400,
    description: 'Crispy rolls filled with shredded fresh vegetables and sweet chili dip.',
    image: 'https://images.unsplash.com/photo-1536510233921-8e5043fce771?w=200&h=200&fit=crop',
    verified: true,
    posCode: 'POS-1003',
  },
  {
    id: 'sync-ext-3',
    type: 'EXISTING',
    name: 'Kottu Roti',
    category: 'Main Course',
    price: 900,
    description: 'Chopped flatbread stir-fried with vegetables, egg, and meat.',
    image: 'https://images.unsplash.com/photo-1563805042-7684c8a9e9bc?w=200&h=200&fit=crop',
    verified: true,
    posCode: 'POS-1004',
  },
  {
    id: 'sync-ext-4',
    type: 'EXISTING',
    name: 'Nasi Goreng',
    category: 'Main Course',
    price: 1100,
    description: 'Indonesian style fried rice with chicken satay and fried egg.',
    image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=200&h=200&fit=crop',
    verified: true,
    posCode: 'POS-1006',
  },
];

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
