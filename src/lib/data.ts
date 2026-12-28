import {
  DEFAULT_RESTAURANT_ID,
  STORAGE_BUCKETS,
  buildSupabasePublicObjectUrl,
} from "@/lib/customer-config";

export interface Portion {
  name: string;
  price: number;
  serves?: string;
  hungerUnits?: number; // 1.0 = full meal for 1 adult
  weightOrCount?: string;
  portionTip?: string;
}

export type SpiceLevel = "mild" | "medium" | "spicy" | "fiery";

export interface MenuTag {
  tagID: string;
  name: string;
  description?: string | null;
}

export interface MenuOffer {
  offerID: string;
  discountType: string;
  value: number;
  criteria?: string | null;
}

export interface MenuItem {
  id: number;
  itemId?: string;
  databaseId?: string;
  title: string;
  description: string;
  category: string;
  portions: Portion[];
  image: string;
  availabilityStatus?: "AVAILABLE" | "SOLD_OUT" | "HIDDEN";
  tags?: MenuTag[];
  offers?: MenuOffer[];
  // Enriched AI Ground-Truth Metadata
  spiceLevel?: SpiceLevel;
  dietary?: ("vegetarian" | "vegan" | "halal" | "gluten-free" | "dairy-free" | "pescatarian")[];
  allergens?: ("gluten" | "eggs" | "dairy" | "nuts" | "seafood" | "coconut")[];
  ingredients?: string[];
  prepTimeMins?: number;
  calories?: string;
  cuisineOrigins?: string[];
  similarCravings?: string[]; // Maps Indian / international food cravings to this dish
  pairings?: number[]; // IDs of MenuItem that pair best with this dish
  idealFor?: string;
  isPopular?: boolean;
}

export const CATEGORIES = [
  "All",
  "Rice & Curry",
  "Kottu & Roti",
  "Hoppers & Traditional",
  "Curries & Sides",
  "Desserts"
];

const SUPABASE_MEAL_IMAGES_BASE = buildSupabasePublicObjectUrl(
  STORAGE_BUCKETS.MENU_IMAGES,
  `items/${DEFAULT_RESTAURANT_ID}`
);

export const ALL_ITEMS: MenuItem[] = [
  {
    id: 1,
    title: "Kottu Roti",
    description: "Classic Sri Lankan street food made with chopped flatbread, vegetables, egg, and spicy curry.",
    category: "Kottu & Roti",
    portions: [
      {
        name: "Regular",
        price: 1200.00,
        serves: "1 Person (Filling)",
        hungerUnits: 1.0,
        weightOrCount: "~450g",
        portionTip: "A hearty single-person meal. Pair with Chicken or Fish Curry for extra gravy."
      },
      {
        name: "Large",
        price: 1600.00,
        serves: "1–2 People (Shareable)",
        hungerUnits: 1.75,
        weightOrCount: "~700g",
        portionTip: "Great for sharing between 2 people (especially with a starter/side) or for 1 person with a big appetite."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/kottu-roti.jpg`,
    spiceLevel: "spicy",
    dietary: ["halal", "dairy-free"],
    allergens: ["gluten", "eggs"],
    ingredients: ["Godhamba flatbread (wheat flour)", "Egg", "Carrots", "Leeks", "Cabbage", "Onions", "Garlic", "Ginger", "Roasted Sri Lankan curry gravy", "Chili"],
    prepTimeMins: 15,
    calories: "680–950 kcal",
    cuisineOrigins: ["Sri Lankan", "South Indian Kothu Parotta style"],
    similarCravings: ["indian", "paratha", "kothu parotta", "roti", "chapati", "naan", "fried rice", "noodles", "street food", "heavy"],
    pairings: [8, 11, 10, 6],
    idealFor: "Heavy dinner or lunch; satisfies both Sri Lankan street-food fans and South Indian Kothu Parotta lovers.",
    isPopular: true
  },
  {
    id: 2,
    title: "Hoppers (Appam)",
    description: "Crispy bowl-shaped pancakes made from fermented rice flour and coconut milk.",
    category: "Hoppers & Traditional",
    portions: [
      {
        name: "Plain",
        price: 100.00,
        serves: "1 Piece (Light — order 3–4 for a meal)",
        hungerUnits: 0.25,
        weightOrCount: "1 bowl-shaped hopper",
        portionTip: "1 Plain Hopper is a single piece. For 1 person's full meal, order 3–4 Hoppers plus a curry or Pol Sambol."
      },
      {
        name: "Egg Hopper",
        price: 200.00,
        serves: "1 Piece with Egg (order 2–3 for a meal)",
        hungerUnits: 0.4,
        weightOrCount: "1 hopper with a soft-cooked egg center",
        portionTip: "Most guests order 1 Egg Hopper + 2 Plain Hoppers per person, paired with Pol Sambol and Chicken or Dhal Curry."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/hoppers.jpg`,
    spiceLevel: "mild",
    dietary: ["halal", "gluten-free", "dairy-free", "vegetarian"],
    allergens: ["eggs", "coconut"], // Note: Plain is vegan/egg-free; Egg Hopper has egg; made with coconut milk
    ingredients: ["Fermented rice flour", "Fresh coconut milk", "Coconut water", "Pinch of sugar & salt", "Egg (only in Egg Hopper portion)"],
    prepTimeMins: 10,
    calories: "120 kcal (Plain) / 195 kcal (Egg)",
    cuisineOrigins: ["Sri Lankan", "South Indian / Kerala Appam"],
    similarCravings: ["indian", "south indian", "dosa", "appam", "crepe", "pancake", "light", "gluten free", "breakfast"],
    pairings: [7, 8, 9, 11],
    idealFor: "Light customizable meal; perfect for guests wanting South Indian Dosa/Appam textures or traditional Sri Lankan comfort food.",
    isPopular: true
  },
  {
    id: 3,
    title: "Kiribath (Milk Rice)",
    description: "Traditional Sri Lankan dish made by cooking rice with rich coconut milk, served in diamond shapes.",
    category: "Hoppers & Traditional",
    portions: [
      {
        name: "Standard",
        price: 600.00,
        serves: "1 Person (3 diamond slices)",
        hungerUnits: 0.85,
        weightOrCount: "3 generous diamond pieces (~350g)",
        portionTip: "Enough for 1 person, or can be shared by 2 as a traditional side. Best enjoyed with fiery Pol Sambol or Chicken Curry."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/kiribath.jpg`,
    spiceLevel: "mild",
    dietary: ["vegetarian", "vegan", "halal", "gluten-free", "dairy-free"],
    allergens: ["coconut"],
    ingredients: ["White country rice", "Thick pure coconut milk", "Sea salt"],
    prepTimeMins: 12,
    calories: "480 kcal",
    cuisineOrigins: ["Sri Lankan Traditional"],
    similarCravings: ["coconut rice", "pongal", "mild", "creamy rice", "vegan", "kid friendly", "traditional"],
    pairings: [7, 8, 11, 9],
    idealFor: "Guests looking for a rich, creamy, non-spicy coconut rice base that pairs wonderfully with spicy sambols and curries."
  },
  {
    id: 4,
    title: "Lamprais",
    description: "A Dutch Burgher delicacy featuring rice, mixed meat curry, blachan, and sambal baked in a banana leaf.",
    category: "Rice & Curry",
    portions: [
      {
        name: "Standard",
        price: 1800.00,
        serves: "1 Person (Complete Festive Meal)",
        hungerUnits: 1.25,
        weightOrCount: "~550g banana-leaf parcel",
        portionTip: "A rich, self-contained feast for 1 hungry diner (no extra sides needed, though Watalappam is a classic dessert pairing)."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/lamprais.jpg`,
    spiceLevel: "medium",
    dietary: ["halal", "dairy-free"],
    allergens: ["eggs", "seafood", "gluten"],
    ingredients: ["Spiced stock-cooked samba rice", "Slow-cooked mixed meat curry", "Brinjal moju (sweet & sour eggplant)", "Seeni sambol (caramelized onion)", "Blachan (shrimp paste condiment)", "Ash plantain", "Frikkadel (spiced cutlet)", "Boiled egg", "Banana leaf"],
    prepTimeMins: 18,
    calories: "890 kcal",
    cuisineOrigins: ["Sri Lankan", "Dutch Burgher Heritage"],
    similarCravings: ["indian", "biryani", "pulao", "pilaf", "nasi goreng", "mixed rice", "festive", "special", "signature"],
    pairings: [6, 10],
    idealFor: "Biryani lovers and guests seeking our most premium, aromatic all-in-one parcel meal.",
    isPopular: true
  },
  {
    id: 5,
    title: "String Hoppers (Idiyappam)",
    description: "Steamed rice flour noodles pressed into delicate circular mats.",
    category: "Hoppers & Traditional",
    portions: [
      {
        name: "10 Pieces",
        price: 400.00,
        serves: "1 Person (10 steamed noodle mats)",
        hungerUnits: 0.85,
        weightOrCount: "10 delicate steamed mats",
        portionTip: "10 pieces is the standard serving for 1 person. Because String Hoppers are plain steamed rice noodles, always order 1–2 curries (like Dhal Curry or Chicken Curry) and Pol Sambol to eat with them!"
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/string-hoppers.jpg`,
    spiceLevel: "mild",
    dietary: ["vegetarian", "vegan", "halal", "gluten-free", "dairy-free"],
    allergens: [],
    ingredients: ["Roasted rice flour", "Steamed water", "Pinch of salt"],
    prepTimeMins: 10,
    calories: "340 kcal",
    cuisineOrigins: ["Sri Lankan", "South Indian (Idiyappam / Sevai)"],
    similarCravings: ["indian", "south indian", "idiyappam", "idli", "sevai", "rice noodles", "steamed", "light", "healthy", "diet"],
    pairings: [9, 7, 8, 11],
    idealFor: "Guests craving authentic South Indian Idiyappam/Idli-style light steamed dishes or healthy gluten-free meals."
  },
  {
    id: 6,
    title: "Watalappam",
    description: "Rich coconut custard pudding made with coconut milk, kithul jaggery, cashew nuts, and warm spices.",
    category: "Desserts",
    portions: [
      {
        name: "Regular",
        price: 500.00,
        serves: "1 Person (Dessert Bowl)",
        hungerUnits: 0.35,
        weightOrCount: "~150g slice/cup",
        portionTip: "Ideal single-serving dessert, or 2 people can share a spoonful after a heavy meal."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/watalappam.jpg`,
    spiceLevel: "mild",
    dietary: ["vegetarian", "halal", "gluten-free", "dairy-free"],
    allergens: ["eggs", "nuts", "coconut"],
    ingredients: ["Thick coconut milk", "Pure kithul jaggery", "Eggs", "Roasted cashew nuts", "Cardamom", "Nutmeg", "Cloves"],
    prepTimeMins: 5,
    calories: "310 kcal",
    cuisineOrigins: ["Sri Lankan Malay Heritage"],
    similarCravings: ["dessert", "sweet", "pudding", "flan", "caramel", "gulab jamun", "payasam", "kheer", "custard"],
    pairings: [1, 4, 12],
    idealFor: "Cooling down the palate after spicy Sri Lankan or Indian curries. (Note: contains cashew nuts and eggs).",
    isPopular: true
  },
  {
    id: 7,
    title: "Pol Sambol",
    description: "A fiery, tangy condiment made from freshly grated coconut, red chilies, onion, and lime juice.",
    category: "Curries & Sides",
    portions: [
      {
        name: "Regular",
        price: 250.00,
        serves: "2–3 People (Shared Side Condiment)",
        hungerUnits: 0.2,
        weightOrCount: "~120g bowl",
        portionTip: "A side condiment rather than a main meal. 1 bowl is plenty for 2–3 people to share alongside Hoppers, String Hoppers, or Kiribath."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/pol-sambol.jpg`,
    spiceLevel: "fiery",
    dietary: ["vegetarian", "vegan", "halal", "gluten-free", "dairy-free"],
    allergens: ["coconut"],
    ingredients: ["Freshly grated coconut", "Crushed red chilies", "Red shallots", "Fresh lime juice", "Sea salt"],
    prepTimeMins: 5,
    calories: "180 kcal",
    cuisineOrigins: ["Sri Lankan", "South Indian Coconut Chutney cousin"],
    similarCravings: ["indian", "chutney", "coconut chutney", "sambal", "spicy side", "condiment"],
    pairings: [2, 3, 5, 9],
    idealFor: "Adding a punch of fiery coconut-chili-lime flavor to Hoppers, String Hoppers, Kiribath, or Rice."
  },
  {
    id: 8,
    title: "Chicken Curry",
    description: "Flavorful Sri Lankan chicken curry cooked in coconut milk with a rich blend of roasted spices.",
    category: "Curries & Sides",
    portions: [
      {
        name: "Regular",
        price: 850.00,
        serves: "1–2 People (Curry Bowl)",
        hungerUnits: 0.65,
        weightOrCount: "~280g (chicken pieces with rich gravy)",
        portionTip: "Served as a curry bowl (no rice/bread included). Order with Hoppers, String Hoppers, Kiribath, or Kottu Roti—1 bowl easily shares between 2 people."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/chicken-curry.jpg`,
    spiceLevel: "spicy",
    dietary: ["halal", "gluten-free", "dairy-free"],
    allergens: ["coconut"],
    ingredients: ["Tender chicken pieces", "Dark roasted Sri Lankan curry powder", "Coconut milk", "Ceylon cinnamon", "Cardamom", "Curry leaves", "Pandan leaf (rampe)", "Lemongrass", "Garlic & ginger"],
    prepTimeMins: 12,
    calories: "420 kcal",
    cuisineOrigins: ["Sri Lankan", "South Asian / Indian Chettinad affinity"],
    similarCravings: ["indian", "butter chicken", "chicken tikka masala", "chicken chettinad", "chicken gravy", "korma", "meat curry"],
    pairings: [2, 5, 3, 1],
    idealFor: "Anyone who loves Indian Chicken Masala or Chettinad curry—pair it with Hoppers or String Hoppers for a complete meal.",
    isPopular: true
  },
  {
    id: 9,
    title: "Dhal Curry (Parippu)",
    description: "Comforting red lentil curry simmered in light coconut milk with turmeric, curry leaves, and mustard seeds.",
    category: "Curries & Sides",
    portions: [
      {
        name: "Regular",
        price: 400.00,
        serves: "2 People (Shared Lentil Curry Bowl)",
        hungerUnits: 0.45,
        weightOrCount: "~250g bowl",
        portionTip: "A creamy lentil side dish (no rice/bread included). 1 Regular bowl is ideal for 1–2 people to dip Hoppers or pour over String Hoppers."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/dhal-curry.jpg`,
    spiceLevel: "mild",
    dietary: ["vegetarian", "vegan", "halal", "gluten-free", "dairy-free"],
    allergens: ["coconut"],
    ingredients: ["Red masoor lentils", "Coconut milk", "Turmeric", "Tempered mustard seeds", "Curry leaves", "Garlic", "Green chili (mild)", "Onions"],
    prepTimeMins: 8,
    calories: "260 kcal",
    cuisineOrigins: ["Sri Lankan", "Indian Dal Tadka / Parippu"],
    similarCravings: ["indian", "dal", "dhal", "lentil", "sambar", "dal tadka", "dal fry", "vegetarian", "mild curry"],
    pairings: [5, 2, 7, 3],
    idealFor: "Indian Dal lovers, vegetarians, and guests who want a mild, comforting curry to balance spicier dishes."
  },
  {
    id: 10,
    title: "Parippu Vada",
    description: "Crunchy and spicy deep-fried lentil fritters packed with onions and chilies.",
    category: "Curries & Sides",
    portions: [
      {
        name: "3 Pieces",
        price: 300.00,
        serves: "1–3 People (3 Crispy Fritters)",
        hungerUnits: 0.4,
        weightOrCount: "3 golden lentil patties",
        portionTip: "Comes with 3 pieces—perfect as a starter for a table of 2–3 people or a crunchy side snack for 1."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/parippu-vada.jpg`,
    spiceLevel: "medium",
    dietary: ["vegetarian", "vegan", "halal", "gluten-free", "dairy-free"],
    allergens: [],
    ingredients: ["Coarsely ground chana dhal (split chickpeas)", "Red onions", "Dried chili flakes", "Green chilies", "Curry leaves", "Fennel seeds"],
    prepTimeMins: 8,
    calories: "290 kcal (for 3 pcs)",
    cuisineOrigins: ["Sri Lankan", "South Indian Masala Vada / Medu Vada"],
    similarCravings: ["indian", "south indian", "vada", "vadai", "masala vada", "medu vada", "pakora", "bhaji", "samosa", "starter", "snack", "appetizer"],
    pairings: [5, 9, 12, 1],
    idealFor: "South Indian Vada/Pakora fans and tables looking for a crispy, shareable vegetarian starter."
  },
  {
    id: 11,
    title: "Fish Curry",
    description: "Spicy and sour fish curry cooked with goraka (garcinia) and an aromatic blend of spices.",
    category: "Curries & Sides",
    portions: [
      {
        name: "Regular",
        price: 950.00,
        serves: "1–2 People (Curry Bowl)",
        hungerUnits: 0.65,
        weightOrCount: "~280g fish steaks in tangy gravy",
        portionTip: "Served as a curry side dish (no rice/roti included). Best paired with String Hoppers, Kiribath, or Plain Hoppers."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/fish-curry.jpg`,
    spiceLevel: "spicy",
    dietary: ["pescatarian", "halal", "gluten-free", "dairy-free"],
    allergens: ["seafood", "coconut"],
    ingredients: ["Fresh firm reef fish", "Goraka (garcinia cambogia)", "Roasted chili & coriander spices", "Fenugreek", "Curry leaves", "Garlic", "Coconut milk"],
    prepTimeMins: 14,
    calories: "360 kcal",
    cuisineOrigins: ["Southern Sri Lankan (Ambul Thiyal / Miris Malu)", "Kerala Meen Moilee / Goan Fish Curry cousin"],
    similarCravings: ["indian", "kerala fish curry", "seafood", "fish", "tangy", "sour", "spicy curry"],
    pairings: [3, 5, 2],
    idealFor: "Seafood lovers and fans of Kerala/Coastal Indian tangy fish curries."
  },
  {
    id: 12,
    title: "Sri Lankan Rice and Curry",
    description: "A complete meal of boiled rice served with a variety of vegetable curries, dhal, sambol, and papadam.",
    category: "Rice & Curry",
    portions: [
      {
        name: "Vegetable",
        price: 700.00,
        serves: "1 Person (Full Vegetarian Thali/Platter)",
        hungerUnits: 1.1,
        weightOrCount: "~500g complete platter",
        portionTip: "A complete, filling 1-person meal with steamed rice, 3 vegetable curries, dhal, sambol, and crispy papadam."
      },
      {
        name: "Chicken/Fish",
        price: 1100.00,
        serves: "1 Person (Full Meat/Fish Thali/Platter)",
        hungerUnits: 1.2,
        weightOrCount: "~550g complete platter",
        portionTip: "Our most balanced 1-person meal—includes rice, your choice of Chicken or Fish curry, vegetable sides, dhal, sambol, and papadam."
      }
    ],
    image: `${SUPABASE_MEAL_IMAGES_BASE}/rice-and-curry.jpg`,
    spiceLevel: "medium",
    dietary: ["halal", "dairy-free"], // Note: Vegetable portion is vegetarian & vegan
    allergens: ["gluten", "coconut"], // Papadam may contain trace gluten; includes pol sambol & dhal curry made with coconut
    ingredients: ["Steamed rice", "Dhal curry (parippu)", "Seasonal vegetable curries", "Pol sambol", "Crispy papadam", "Chicken or Fish curry (in Chicken/Fish portion)"],
    prepTimeMins: 12,
    calories: "650–820 kcal",
    cuisineOrigins: ["Sri Lankan", "South Indian Thali / Meals"],
    similarCravings: ["indian", "thali", "south indian meals", "rice plate", "balanced meal", "vegetarian meal", "lunch"],
    pairings: [10, 6],
    idealFor: "Guests wanting a traditional Sri Lankan Rice & Curry or an Indian Thali-style platter with multiple curries on one plate.",
    isPopular: true
  }
];
