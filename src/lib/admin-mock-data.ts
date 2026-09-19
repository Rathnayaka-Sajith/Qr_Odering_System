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

export interface DashboardStat {
  label: string;
  value: string;
  change: string;
  changeType: 'positive' | 'negative' | 'neutral';
  icon: string;
}

export const mockTables: RestaurantTable[] = [
  { 
    id: 't1', name: 'Table P-04', typeIcon: 'umbrella', seats: 4, shape: 'SQUARE', 
    status: 'occupied', statusDetail: '42m', location: 'Outdoor Patio', subLocation: 'Pergola West', 
    server: 'Diego M.', paymentStatus: 'Pay-At-Table: Enabled', 
    qrCodeUrl: '/qr/t1.png', qrCodeLabel: 'ORDER & PAY'
  },
  { 
    id: 't2', name: 'Table T-01', typeIcon: 'utensils', seats: 2, shape: 'ROUND', 
    status: 'available', location: 'Main Dining', subLocation: 'Front Bay', 
    turnTime: 'Turned 4m ago', paymentStatus: 'Ordering: Active', 
    qrCodeUrl: '/qr/t2.png', qrCodeLabel: 'ORDER & PAY'
  },
  { 
    id: 't3', name: 'Booth B-01', typeIcon: 'sofa', seats: 6, shape: 'BOOTH', 
    status: 'occupied', statusDetail: '1h 10m', location: 'Main Dining', subLocation: 'North Wall', 
    checkDetails: 'Check #419 • $248.50', server: 'Chloe K.', paymentStatus: 'Pay-At-Table: Enabled', 
    qrCodeUrl: '/qr/t3.png', qrCodeLabel: 'ORDER & PAY'
  },
  { 
    id: 't4', name: 'Bar BAR-03', typeIcon: 'glass', seats: 2, shape: 'HIGH TOP', 
    status: 'occupied', statusDetail: '18m', location: 'Cocktail Lounge', subLocation: 'Island A', 
    checkDetails: 'Direct Tab: $54.00', paymentStatus: 'Speed-Pay Enabled', 
    qrCodeUrl: '/qr/t4.png', qrCodeLabel: 'ORDER & PAY'
  },
  { 
    id: 't5', name: 'Suite PDR-01', typeIcon: 'door', seats: 12, shape: 'RECTANGULAR', 
    status: 'reserved', statusDetail: '7:30 PM', location: 'Private Dining', subLocation: 'Cellar Room', 
    partyName: 'Vance Corporate (8p)', extraInfo: 'Preset Tasting Menu', paymentStatus: 'Ordering: Active', 
    qrCodeUrl: '/qr/t5.png', qrCodeLabel: 'VIP PORTAL'
  },
  { 
    id: 't6', name: 'Table P-02', typeIcon: 'umbrella', seats: 4, shape: 'SQUARE', 
    status: 'available', location: 'Outdoor Patio', subLocation: 'Fountain Deck', 
    extraInfo: 'Sunshade Deployed', paymentStatus: 'Pay-At-Table: Enabled', 
    qrCodeUrl: '/qr/t6.png', qrCodeLabel: 'ORDER & PAY'
  },
];

export const mockMenuItems: AdminMenuItem[] = [
  {
    id: 'm1',
    name: 'Vegetable Samosa',
    description: 'Crispy pastry filled with spiced potatoes and peas.',
    category: 'Appetizers',
    price: 350,
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm2',
    name: 'Hot Butter Cuttlefish',
    description: 'Crispy fried cuttlefish tossed in spicy butter sauce.',
    category: 'Appetizers',
    price: 1200,
    image: 'https://images.unsplash.com/photo-1599487405702-3e33f38031d7?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm3',
    name: 'Spring Rolls',
    description: 'Crispy rolls filled with shredded vegetables.',
    category: 'Appetizers',
    price: 400,
    image: 'https://images.unsplash.com/photo-1536510233921-8e5043fce771?w=200&h=200&fit=crop',
    soldOut: true
  },
  {
    id: 'm4',
    name: 'Kottu Roti',
    description: 'Chopped flatbread stir-fried with vegetables, egg, and meat.',
    category: 'Main Course',
    price: 900,
    image: 'https://images.unsplash.com/photo-1563805042-7684c8a9e9bc?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm5',
    name: 'Chicken Rice and Curry',
    description: 'Traditional Sri Lankan rice and curry with chicken.',
    category: 'Main Course',
    price: 750,
    image: 'https://images.unsplash.com/photo-1627308595229-7830f5c90683?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm6',
    name: 'Nasi Goreng',
    description: 'Indonesian style fried rice with chicken satay and fried egg.',
    category: 'Main Course',
    price: 1100,
    image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm7',
    name: 'Lion Lager',
    description: 'Chilled local beer.',
    category: 'Drinks',
    price: 500,
    image: 'https://images.unsplash.com/photo-1614316311899-31ee8de0e1e6?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm8',
    name: 'Iced Milo',
    description: 'Refreshing cold chocolate malt drink.',
    category: 'Drinks',
    price: 350,
    image: 'https://images.unsplash.com/photo-1572490122747-3968b75bb8ef?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm9',
    name: 'Fresh Passion Fruit Juice',
    description: 'Freshly squeezed passion fruit juice.',
    category: 'Drinks',
    price: 450,
    image: 'https://images.unsplash.com/photo-1597403491447-3ab08f8e445d?w=200&h=200&fit=crop',
    soldOut: true
  },
  {
    id: 'm10',
    name: 'Watalappan',
    description: 'Traditional coconut custard pudding made with jaggery.',
    category: 'Desserts',
    price: 400,
    image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm11',
    name: 'Curd & Treacle',
    description: 'Buffalo curd topped with sweet palm treacle.',
    category: 'Desserts',
    price: 350,
    image: 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=200&h=200&fit=crop',
    soldOut: false
  },
  {
    id: 'm12',
    name: 'Chocolate Biscuit Pudding',
    description: 'Classic Sri Lankan dessert with layers of biscuits and chocolate cream.',
    category: 'Desserts',
    price: 450,
    image: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?w=200&h=200&fit=crop',
    soldOut: false
  }
];

export const mockCategories = ['All', 'Appetizers', 'Main Course', 'Drinks', 'Desserts'];

export const mockCsvHeaders = ['item_name', 'price', 'category', 'description', 'is_available', 'image_url'];

export const mockDashboardStats: DashboardStat[] = [
  { label: 'Total Tables', value: '12', change: '0%', changeType: 'neutral', icon: 'table' },
  { label: 'Active Orders', value: '8', change: '+2', changeType: 'positive', icon: 'clipboard-list' },
  { label: 'Menu Items', value: '45', change: '+5', changeType: 'positive', icon: 'utensils' },
  { label: "Today's Revenue", value: 'Rs. 24,500', change: '+12%', changeType: 'positive', icon: 'dollar-sign' }
];

export const dbFields = [
  { field: 'Item Name', required: true },
  { field: 'Price', required: true },
  { field: 'Category', required: true },
  { field: 'Description', required: false },
  { field: 'Status', required: false }
];
