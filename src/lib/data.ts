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

export const CATEGORIES = [
  "All", 
  "Rice & Curry", 
  "Kottu & Roti", 
  "Hoppers & Traditional", 
  "Curries & Sides", 
  "Desserts"
];

export const ALL_ITEMS: MenuItem[] = [
  {
    id: 1,
    title: "Kottu Roti",
    description: "Classic Sri Lankan street food made with chopped flatbread, vegetables, egg, and spicy curry.",
    category: "Kottu & Roti",
    portions: [
      { name: "Regular", price: 1200.00 },
      { name: "Large", price: 1600.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Kottu_Roti_(mit_Meeresfr%C3%BCchten).jpg"
  },
  {
    id: 2,
    title: "Hoppers (Appam)",
    description: "Crispy bowl-shaped pancakes made from fermented rice flour and coconut milk.",
    category: "Hoppers & Traditional",
    portions: [
      { name: "Plain", price: 100.00 },
      { name: "Egg Hopper", price: 200.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Appam_(Kerala_dish).jpg"
  },
  {
    id: 3,
    title: "Kiribath (Milk Rice)",
    description: "Traditional Sri Lankan dish made by cooking rice with rich coconut milk, served in diamond shapes.",
    category: "Hoppers & Traditional",
    portions: [
      { name: "Standard", price: 600.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Kiribath_(milk_rice).jpg"
  },
  {
    id: 4,
    title: "Lamprais",
    description: "A Dutch Burgher delicacy featuring rice, mixed meat curry, blachan, and sambal baked in a banana leaf.",
    category: "Rice & Curry",
    portions: [
      { name: "Standard", price: 1800.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Lamprais_(SL).jpg"
  },
  {
    id: 5,
    title: "String Hoppers (Idiyappam)",
    description: "Steamed rice flour noodles pressed into delicate circular mats.",
    category: "Hoppers & Traditional",
    portions: [
      { name: "10 Pieces", price: 400.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Idiyappam(Rice_noodles_with_coconut_milk).jpg"
  },
  {
    id: 6,
    title: "Watalappam",
    description: "Rich coconut custard pudding made with coconut milk, kithul jaggery, cashew nuts, and warm spices.",
    category: "Desserts",
    portions: [
      { name: "Regular", price: 500.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Watalappan_(23091763250).jpg"
  },
  {
    id: 7,
    title: "Pol Sambol",
    description: "A fiery, tangy condiment made from freshly grated coconut, red chilies, onion, and lime juice.",
    category: "Curries & Sides",
    portions: [
      { name: "Regular", price: 250.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Coconut_Sambol.jpg"
  },
  {
    id: 8,
    title: "Chicken Curry",
    description: "Flavorful Sri Lankan chicken curry cooked in coconut milk with a rich blend of roasted spices.",
    category: "Curries & Sides",
    portions: [
      { name: "Regular", price: 850.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Appam_with_Chicken_Curry_(9191503698).jpg"
  },
  {
    id: 9,
    title: "Dhal Curry (Parippu)",
    description: "Comforting red lentil curry simmered in light coconut milk with turmeric, curry leaves, and mustard seeds.",
    category: "Curries & Sides",
    portions: [
      { name: "Regular", price: 400.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Dal_soup_(Indian_lentil_dish).jpg"
  },
  {
    id: 10,
    title: "Parippu Vada",
    description: "Crunchy and spicy deep-fried lentil fritters packed with onions and chilies.",
    category: "Curries & Sides",
    portions: [
      { name: "3 Pieces", price: 300.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Parippu_Vada_aka_Paruppu_Vadai_-_Vada_made_with_Lentil.jpg"
  },
  {
    id: 11,
    title: "Fish Curry",
    description: "Spicy and sour fish curry cooked with goraka (garcinia) and an aromatic blend of spices.",
    category: "Curries & Sides",
    portions: [
      { name: "Regular", price: 950.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Meen_Curry.jpg"
  },
  {
    id: 12,
    title: "Sri Lankan Rice and Curry",
    description: "A complete meal of boiled rice served with a variety of vegetable curries, dhal, sambol, and papadam.",
    category: "Rice & Curry",
    portions: [
      { name: "Vegetable", price: 700.00 },
      { name: "Chicken/Fish", price: 1100.00 }
    ],
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Sri_lanka_food_in_usa_(2252037176).jpg"
  }
];
