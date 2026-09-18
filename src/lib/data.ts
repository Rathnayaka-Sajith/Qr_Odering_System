export interface Portion {
  name: string;
  price: number;
}

export interface MenuItem {
  id: number;
  title: string;
  description: string;
  category: string;
  portions: Portion[];
  image: string;
}

export const CATEGORIES = ["All", "Signature Dishes", "Rice & Curry", "Kottu & Roti"];

export const ALL_ITEMS: MenuItem[] = [
  {
    id: 1,
    title: "Chicken Cheese Kottu",
    description: "Roasted chicken, melted cheese, vegetables, and chopped roti mixed with Sri Lankan spices. A classic favorite with a cheesy twist.",
    category: "Kottu & Roti",
    portions: [
      { name: "Regular", price: 1200.00 },
      { name: "Large", price: 1600.00 }
    ],
    image: "https://images.unsplash.com/photo-1634789505298-6cecb52b31a8?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 2,
    title: "Seafood Fried Rice",
    description: "Basmati rice stir-fried with fresh prawns, cuttlefish, egg, and fresh vegetables seasoned with soy and chili.",
    category: "Signature Dishes",
    portions: [
      { name: "Regular", price: 1500.00 },
      { name: "Family Pack", price: 2800.00 }
    ],
    image: "https://images.unsplash.com/photo-1603133872878-f1f510200840?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 3,
    title: "Rice and Curry (Chicken)",
    description: "Authentic Sri Lankan meal with red or white rice served with spicy chicken curry, creamy dhal, mallum, and crispy papadam.",
    category: "Rice & Curry",
    portions: [
      { name: "Standard", price: 850.00 }
    ],
    image: "https://images.unsplash.com/photo-1596797038530-2c107229654b?q=80&w=600&auto=format&fit=crop"
  }
];
