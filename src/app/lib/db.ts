import { Product, Order, DeliveryArea, GlobalDeliveryPricingConfig, CustomerNotificationLog, AnalyticsSummary, USD_TO_INR, UserAccount, RewardConfig } from '../types';
import { generateFullPinToPinWhatsAppText, getStatusNotificationMessage } from './notifications';
import { DEFAULT_REWARD_CONFIG, normalizePhone, hashPassword, verifyPassword, computeRewardForOrder } from './userAuth';

// ============================================================
// BELLA CIAO SEAFOOODS — CENTRAL DATABASE STORE
// Connects to PostgreSQL / MongoDB when DATABASE_URL is set in .env
// Falls back to in-memory persistent store for instant execution
// ============================================================

export interface DatabaseState {
  products: Product[];
  orders: Order[];
  deliveryAreas: DeliveryArea[];
  pricingConfig: GlobalDeliveryPricingConfig;
  notificationLogs: CustomerNotificationLog[];
}

// Initial Seed Data matching Customer App (userpage)
const initialProducts: Product[] = [
  {
    id: "prod-tuna",
    name: "Fresh Yellowfin Tuna",
    tag: "Boat Fresh",
    description: "Caught daily in the deep waters of the Bay of Bengal. Rich in flavor, perfect for steaks or sashimi.",
    matter: "Wild-caught offshore Yellowfin Tuna landed fresh each afternoon at Fishing Harbour. Lean, firm ruby-red loins with zero muddy aftertaste—high in natural Omega-3 fatty acids and protein.",
    pricePerKg: 24.5,
    stockKg: 45,
    isInStock: true,
    isTodaysSpecial: true,
    category: 'fresh-catch',
    image: "/images/tuna.png",
    recipe: {
      dishTitle: "Pepper-Crusted Seared Yellowfin Tuna",
      prepTime: "10 mins",
      cookTime: "6 mins",
      bestFor: "High-Heat Sear, Grill & Sashimi",
      ingredients: ["Yellowfin Tuna Steaks", "Crushed Black Pepper", "Sea Salt", "Sesame / Olive Oil", "Soy & Lime Dressing", "Fresh Coriander"],
      steps: [
        { title: "Pat Steaks Bone-Dry", detail: "Blot tuna steaks with kitchen paper and brush lightly with sesame oil and coarse black pepper.", durationSec: 6 },
        { title: "Searing Hot Skillet", detail: "Heat cast-iron skillet until shimmering; sear tuna 60–90 seconds per side so edges turn crisp.", durationSec: 7 },
        { title: "Rest & Slice Across Grain", detail: "Transfer to board for 2 minutes, then slice into thick medallions against the grain.", durationSec: 8 },
        { title: "Drizzle Citrus Soy", detail: "Finish with lime juice, soy glaze, and toasted sesame seeds before serving.", durationSec: 7 },
      ],
    },
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-salmon",
    name: "Atlantic Salmon Fillet",
    tag: "Today's Special",
    description: "Sashimi-grade, skin-on fresh salmon fillet. High omega-3 content for a healthy meal.",
    matter: "Cold-chain air-chilled Atlantic Salmon fillet with delicate silver skin and rich marbling. Pin-boned cleanly for crisp pan-searing, oven baking, or homemade poke bowls.",
    pricePerKg: 19.99,
    stockKg: 30,
    isInStock: true,
    isTodaysSpecial: true,
    category: 'fresh-catch',
    image: "/images/salmon.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-snapper",
    name: "Red Snapper",
    tag: "Marine Catch",
    description: "Whole red snapper. Sweet, mild flavor with firm texture. Great for grilling or curry.",
    matter: "Reef-caught Bay of Bengal Red Snapper prized for its moist, flaky pearl-white meat and delicate sweetness. Holds shape beautifully in Andhra tamarind pulusu or banana-leaf grill.",
    pricePerKg: 14.5,
    stockKg: 20,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'sea-fish',
    image: "/images/snapper.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-prawns",
    name: "Jumbo Tiger Prawns",
    tag: "Bestseller",
    description: "Freshly harvested prawns, sweet and crunchy. Ideal for butter garlic or Vizag-style masala.",
    matter: "Wild coastal Jumbo Tiger Prawns sorted fresh off day-boats. Crisp, snappy bite with natural sweetness—available whole or tail-on deveined.",
    pricePerKg: 28.0,
    stockKg: 15,
    isInStock: true,
    isTodaysSpecial: true,
    category: 'prawns',
    image: "/images/prawns.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-cod",
    name: "Pacific Cod Fillet",
    tag: "Boneless",
    description: "Flaky white fish with a mild, clean flavor profile. Sourced sustainably, perfect for frying.",
    matter: "100% boneless, skinless Pacific Cod fillet with snow-white large flakes and clean mild sweetness—an all-time favorite for crisp batter fry and butter-herb roasting.",
    pricePerKg: 16.5,
    stockKg: 25,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'sea-fish',
    image: "/images/cod.png",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-crab-blue",
    name: "Blue Swimmer Crab (Whole)",
    tag: "Fresh Catch",
    description: "Sweet, tender coastal crab meat ideal for spicy Vizag crab masala or pepper roast.",
    matter: "Fresh coastal Blue Swimmer Crabs harvested daily near Visakhapatnam estuary waters. Thin shells pack generous sweet lump meat and rich claw juiciness.",
    pricePerKg: 480 / USD_TO_INR,
    stockKg: 18,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'crabs',
    image: "/images/crabs.jpg",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-mud-crab",
    name: "Mud Crab (Cleaned & Halved)",
    tag: "Popular",
    description: "Meaty live-caught mud crab halved and de-gilled for effortless rich curries.",
    matter: "Live-caught mangrove Mud Crabs scrubbed clean, de-gilled, and halved by our harbour cutters so thick pepper-garlic gravies coat every sweet claw.",
    pricePerKg: 690 / USD_TO_INR,
    stockKg: 12,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'crabs',
    image: "/images/mud-crab.jpg",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-butterfly-prawns",
    name: "Butterfly Garlic-Ready Prawns",
    tag: "Zero Waste",
    description: "Deveined, tail-on butterfly prawns ready for pan-searing, grilling, or golden fry.",
    matter: "Hand-butterflied and deveined sea prawns with the tail shell intact for easy pickup—zero prep waste and cook in under 6 minutes.",
    pricePerKg: 580 / USD_TO_INR,
    stockKg: 22,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'prawns',
    image: "/images/butterfly-prawns.jpg",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-seer",
    name: "Seer Fish / Vanjaram Steaks",
    tag: "Chef's Pick",
    description: "Single-bone firm kingfish steaks prized across Andhra homes for tawa fry and pulusu.",
    matter: "Centre-cut Visakhapatnam Vanjaram (Seer Fish) steaks with a single central bone and rich meaty texture that holds bold spices during high-heat tawa searing.",
    pricePerKg: 780 / USD_TO_INR,
    stockKg: 20,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'sea-fish',
    image: "/images/seer-fish.jpg",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-pomfret",
    name: "Silver Pomfret (Whole Cleaned)",
    tag: "Harbour Favorite",
    description: "Buttery, melt-in-mouth flatfish gutted and scaled for stuffed fry or tandoor.",
    matter: "Single-bone Silver Pomfret with delicate buttery white flesh—cleaned, gutted, and scored for coastal masala marinade or whole tandoori roast.",
    pricePerKg: 720 / USD_TO_INR,
    stockKg: 16,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'sea-fish',
    image: "/images/pomfret.jpg",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-rohu",
    name: "Rohu Curry Cuts (Bengali Cut)",
    tag: "Daily Fresh",
    description: "Soft, flaky freshwater cuts trimmed for traditional mustard, tomato, or gongura curries.",
    matter: "Freshwater Rohu neatly cut into even Bengali curry pieces—tender, juicy flesh that absorbs tangy tamarind and mustard gravies effortlessly.",
    pricePerKg: 260 / USD_TO_INR,
    stockKg: 35,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'sea-fish',
    image: "/images/freshwater-fish.jpg",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-dry-anchovies",
    name: "Sun-Dried Nethallu (Anchovies)",
    tag: "Coastal Special",
    description: "Sand-free sun-dried anchovies — crisp and savory for classic Andhra fry and rasam.",
    matter: "Hygienically elevated-rack sun-dried coastal Nethallu (Anchovies) sorted free of coastal sand and shells for aromatic crispy garlic roast.",
    pricePerKg: 260 / USD_TO_INR,
    stockKg: 40,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'dry-fish',
    image: "/images/dry-fish.jpg",
    updatedAt: new Date().toISOString(),
  },
  {
    id: "prod-lobster-whole",
    name: "Spiny Rock Lobster (Whole)",
    tag: "Premium",
    description: "Whole coastal rock lobster with rich, sweet tail and claw meat for gourmet feasts.",
    matter: "Live-landed Bay of Bengal Spiny Rock Lobster packed chilled in thermal ice—luxuriously sweet tail meat suited for garlic-herb broiling or charcoal grilling.",
    pricePerKg: 1290 / USD_TO_INR,
    stockKg: 10,
    isInStock: true,
    isTodaysSpecial: false,
    category: 'sea-fish',
    image: "/images/lobster-whole.jpg",
    updatedAt: new Date().toISOString(),
  },
];

const initialDeliveryAreas: DeliveryArea[] = [
  { id: 'zone-0', name: 'Fishing Harbour Depot (Base)', distanceKm: 0, fee: 0, perKmRate: 0, isBaseZone: true },
  { id: 'zone-1', name: "Lawson's Bay Colony", distanceKm: 2, fee: 20, perKmRate: 10 },
  { id: 'zone-2', name: 'Pedda Waltair / AU Campus', distanceKm: 2.5, fee: 25, perKmRate: 10 },
  { id: 'zone-3', name: 'Beach Road / Pandurangapuram', distanceKm: 3, fee: 30, perKmRate: 10 },
  { id: 'zone-4', name: 'Siripuram', distanceKm: 3.5, fee: 35, perKmRate: 10 },
  { id: 'zone-5', name: 'RK Beach / Park Hotel Area', distanceKm: 3.5, fee: 35, perKmRate: 10 },
  { id: 'zone-6', name: 'MVP Colony', distanceKm: 4, fee: 40, perKmRate: 10 },
  { id: 'zone-7', name: 'Maharanipeta (KGH Area)', distanceKm: 4.5, fee: 45, perKmRate: 10 },
  { id: 'zone-8', name: 'CBM Compound', distanceKm: 4.5, fee: 45, perKmRate: 10 },
  { id: 'zone-9', name: 'Jagadamba Junction', distanceKm: 5, fee: 50, perKmRate: 10 },
  { id: 'zone-10', name: 'Dwaraka Nagar (RTC Complex)', distanceKm: 5.5, fee: 55, perKmRate: 10 },
  { id: 'zone-11', name: 'Seethammadhara', distanceKm: 6, fee: 60, perKmRate: 10 },
  { id: 'zone-12', name: 'Maddilapalem', distanceKm: 6, fee: 60, perKmRate: 10 },
  { id: 'zone-13', name: 'Isukathota', distanceKm: 6.5, fee: 65, perKmRate: 10 },
  { id: 'zone-14', name: 'Old Town / One Town', distanceKm: 7, fee: 70, perKmRate: 10 },
  { id: 'zone-15', name: 'Akkayyapalem', distanceKm: 7.5, fee: 75, perKmRate: 10 },
  { id: 'zone-16', name: 'Dondaparthy / Railway Station', distanceKm: 7.5, fee: 75, perKmRate: 10 },
  { id: 'zone-17', name: 'Hanumanthawaka Junction', distanceKm: 7.5, fee: 75, perKmRate: 10 },
  { id: 'zone-18', name: 'Arilova / Health City', distanceKm: 9, fee: 90, perKmRate: 10 },
  { id: 'zone-19', name: 'Yendada', distanceKm: 10, fee: 100, perKmRate: 10 },
  { id: 'zone-20', name: 'Rushikonda / IT Hill', distanceKm: 12, fee: 120, perKmRate: 10 },
  { id: 'zone-21', name: 'NAD Junction', distanceKm: 12, fee: 120, perKmRate: 10 },
  { id: 'zone-22', name: 'Gopalapatnam', distanceKm: 14, fee: 140, perKmRate: 10 },
  { id: 'zone-23', name: 'Madhurawada', distanceKm: 14, fee: 140, perKmRate: 10 },
  { id: 'zone-24', name: 'Simhachalam', distanceKm: 16, fee: 160, perKmRate: 10 },
  { id: 'zone-25', name: 'Kommadi Junction', distanceKm: 16, fee: 160, perKmRate: 10 },
  { id: 'zone-26', name: 'Gajuwaka / BHPV', distanceKm: 16, fee: 160, perKmRate: 10 },
  { id: 'zone-27', name: 'Pendurthi', distanceKm: 19, fee: 190, perKmRate: 10 },
  { id: 'zone-28', name: 'Kurmannapalem / Steel Plant', distanceKm: 22, fee: 220, perKmRate: 10 },
  { id: 'zone-29', name: 'Duvvada Area', distanceKm: 24, fee: 240, perKmRate: 10 },
  { id: 'zone-30', name: 'Bheemunipatnam (Bheemili)', distanceKm: 26, fee: 260, perKmRate: 10 },
  { id: 'zone-31', name: 'Anakapalle', distanceKm: 40, fee: 400, perKmRate: 10 },
];

const initialPricingConfig: GlobalDeliveryPricingConfig = {
  portName: "Fishing Harbour, Visakhapatnam",
  baseKm: 1,
  baseFee: 0,
  perKmFee: 10,
  minimumOrderValueFreeDelivery: 1500,
  weightSlabKg: 2,
  cuttingFeePerSlab: 20,
  packagingIceFeePerSlab: 40,
  packagingNormalFeePerSlab: 20,
};

const initialOrders: Order[] = [
  {
    id: "ord-vzg801",
    customerName: "Ramesh Varma",
    customerPhone: "+91 98480 12345",
    items: [
      { productId: "prod-tuna", productName: "Fresh Yellowfin Tuna", quantityKg: 2, pricePerKg: 24.5, processingType: "cut", packagingType: "ice" },
      { productId: "prod-prawns", productName: "Jumbo Tiger Prawns", quantityKg: 1, pricePerKg: 28.0, processingType: "whole", packagingType: "ice" },
    ],
    itemsTotal: 77.0, // in USD
    deliveryDistanceKm: 6,
    deliveryFee: 0.94,
    grandTotal: 77.94,
    status: "pending_verification",
    deliveryAddress: "Flat 402, Sea Breeze Apts, MVP Colony, Visakhapatnam",
    paymentMethod: "Cash on Delivery",
    specialInstructions: "Please clean and cut into curry pieces.",
    fulfillmentTier: "fresh_tuna",
    scheduledDeliveryTime: new Date().toISOString(),
    verificationLogs: [],
    notificationLogs: [
      {
        id: "notif-101",
        orderId: "ord-vzg801",
        customerName: "Ramesh Varma",
        customerPhone: "+91 98480 12345",
        status: "pending_verification",
        message: "Your order #ord-vzg801 has been received at Fishing Harbour port! We are reviewing fresh boat arrivals.",
        sentAt: new Date(Date.now() - 3600000).toISOString(),
        channel: "WhatsApp",
      }
    ],
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "ord-vzg802",
    customerName: "Priya Rao",
    customerPhone: "+91 91771 98765",
    items: [
      { productId: "prod-salmon", productName: "Atlantic Salmon Fillet", quantityKg: 1.5, pricePerKg: 19.99, processingType: "cut", packagingType: "ice" },
    ],
    itemsTotal: 29.985,
    deliveryDistanceKm: 8,
    deliveryFee: 1.13,
    grandTotal: 31.115,
    status: "accepted",
    deliveryAddress: "Door 12-4-8, Lawsons Bay Colony, Visakhapatnam",
    paymentMethod: "UPI / Online Payment",
    specialInstructions: "Sashimi thin slicing requested.",
    fulfillmentTier: "general_order",
    scheduledDeliveryTime: new Date().toISOString(),
    verificationLogs: [],
    notificationLogs: [
      {
        id: "notif-102",
        orderId: "ord-vzg802",
        customerName: "Priya Rao",
        customerPhone: "+91 91771 98765",
        status: "accepted",
        message: "Order #ord-vzg802 ACCEPTED! Your fresh salmon is selected and packed in insulated ice.",
        sentAt: new Date(Date.now() - 1800000).toISOString(),
        channel: "WhatsApp",
      }
    ],
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "ord-vzg803",
    customerName: "Srinivas K.",
    customerPhone: "+91 94401 55443",
    items: [
      { productId: "prod-snapper", productName: "Red Snapper", quantityKg: 3, pricePerKg: 14.5, processingType: "whole", packagingType: "ice" }
    ],
    itemsTotal: 43.5,
    deliveryDistanceKm: 12,
    deliveryFee: 1.51,
    grandTotal: 45.01,
    status: "out_for_delivery",
    deliveryAddress: "Plot 88, Near Steel Plant Gate, Gajuwaka, Visakhapatnam",
    paymentMethod: "Cash on Delivery",
    specialInstructions: "Call upon reaching main gate.",
    fulfillmentTier: "general_order",
    scheduledDeliveryTime: new Date().toISOString(),
    verificationLogs: [],
    notificationLogs: [
      {
        id: "notif-103",
        orderId: "ord-vzg803",
        customerName: "Srinivas K.",
        customerPhone: "+91 94401 55443",
        status: "out_for_delivery",
        message: "🚚 OUT FOR DELIVERY! Driver Prasad (+91 98480 00111) is en route with your fresh Red Snapper from Fishing Harbour.",
        sentAt: new Date(Date.now() - 900000).toISOString(),
        channel: "WhatsApp",
      }
    ],
    createdAt: new Date(Date.now() - 10800000).toISOString(),
    updatedAt: new Date(Date.now() - 900000).toISOString(),
  },
  {
    id: "ord-vzg804",
    customerName: "Anitha Devi",
    customerPhone: "+91 98662 33221",
    items: [
      { productId: "prod-cod", productName: "Pacific Cod Fillet", quantityKg: 2, pricePerKg: 16.5, processingType: "cut", packagingType: "ice" }
    ],
    itemsTotal: 33.0,
    deliveryDistanceKm: 5,
    deliveryFee: 0.84,
    grandTotal: 33.84,
    status: "delivered",
    deliveryAddress: "H.No 4-55, Beach Road, Siripuram, Visakhapatnam",
    paymentMethod: "UPI",
    specialInstructions: "Delivered cleanly.",
    fulfillmentTier: "general_order",
    scheduledDeliveryTime: new Date().toISOString(),
    verificationLogs: [],
    notificationLogs: [
      {
        id: "notif-104",
        orderId: "ord-vzg804",
        customerName: "Anitha Devi",
        customerPhone: "+91 98662 33221",
        status: "delivered",
        message: "✅ DELIVERED! Thank you for ordering from Bella Ciao SeaFooods. Enjoy your fresh seafood!",
        sentAt: new Date(Date.now() - 300000).toISOString(),
        channel: "WhatsApp",
      }
    ],
    createdAt: new Date(Date.now() - 14400000).toISOString(),
    updatedAt: new Date(Date.now() - 300000).toISOString(),
  }
];

function normalizeInstagramInput(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('@')) {
    return `https://www.instagram.com/${trimmed.slice(1).replace(/^\/+/, '')}`;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^instagram\.com\//i.test(trimmed) || /^www\.instagram\.com\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return `https://www.instagram.com/${trimmed.replace(/^\/+/, '')}`;
}

interface StoredUserRecord extends UserAccount {
  passwordHash: string;
}

// Global in-memory storage singleton
class Database {
  private products: Product[] = [...initialProducts];
  private orders: Order[] = [...initialOrders];
  private deliveryAreas: DeliveryArea[] = [...initialDeliveryAreas];
  private pricingConfig: GlobalDeliveryPricingConfig = { ...initialPricingConfig };
  private rewardConfig: RewardConfig = { ...DEFAULT_REWARD_CONFIG };
  private storeSettings: { instagramUrl: string } = { instagramUrl: 'https://www.instagram.com/bellaciaoseafoods/' };
  private users: StoredUserRecord[] = [];
  private notificationLogs: CustomerNotificationLog[] = [
    ...initialOrders.flatMap(o => o.notificationLogs)
  ];

  // Products CRUD
  getProducts(): Product[] {
    return this.products;
  }

  getProductById(id: string): Product | undefined {
    return this.products.find(p => p.id === id);
  }

  addProduct(newProduct: Omit<Product, 'id' | 'updatedAt'>): Product {
    const product: Product = {
      ...newProduct,
      id: `prod-${Date.now().toString(36)}`,
      updatedAt: new Date().toISOString(),
    };
    this.products.unshift(product);
    return product;
  }

  updateProduct(id: string, updates: Partial<Product>): Product | undefined {
    const idx = this.products.findIndex(p => p.id === id);
    if (idx === -1) return undefined;
    this.products[idx] = {
      ...this.products[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.products[idx];
  }

  deleteProduct(id: string): boolean {
    const initialLen = this.products.length;
    this.products = this.products.filter(p => p.id !== id);
    return this.products.length < initialLen;
  }

  // Orders CRUD & Notification Trigger
  getOrders(): Order[] {
    return this.orders;
  }

  getOrderById(id: string): Order | undefined {
    return this.orders.find(o => o.id === id);
  }

  createOrder(orderData: Partial<Order>): Order {
    const normalizedPhone = normalizePhone(orderData.customerPhone || "");
    const matchedUser =
      (orderData.userId && this.users.find((u) => u.id === orderData.userId)) ||
      (normalizedPhone ? this.users.find((u) => u.phone === normalizedPhone) : undefined);

    let userOrderNumber = orderData.userOrderNumber;
    let rewardResult: ReturnType<typeof computeRewardForOrder> = {
      rewardApplied: false,
      rewardDiscountInr: 0,
      rewardDiscountUsd: 0,
    };

    if (matchedUser) {
      matchedUser.orderCount += 1;
      if (orderData.customerName && !matchedUser.name) matchedUser.name = orderData.customerName;
      if (orderData.deliveryAddress && !matchedUser.address) matchedUser.address = orderData.deliveryAddress;
      userOrderNumber = matchedUser.orderCount;
      rewardResult = computeRewardForOrder(
        userOrderNumber,
        orderData.itemsTotal || 0,
        this.rewardConfig
      );
    }

    const baseGrandTotal = orderData.grandTotal || 0;
    const finalGrandTotal = orderData.rewardApplied
      ? baseGrandTotal
      : Math.max(0, baseGrandTotal - rewardResult.rewardDiscountUsd);

    const newOrder: Order = {
      id: orderData.id || `ord-${Date.now().toString(36).slice(-6)}`,
      customerName: orderData.customerName || "Valued Customer",
      customerPhone: orderData.customerPhone || "+91 99999 99999",
      items: orderData.items || [],
      itemsTotal: orderData.itemsTotal || 0,
      deliveryDistanceKm: orderData.deliveryDistanceKm || 0,
      deliveryFee: orderData.deliveryFee || 0,
      grandTotal: finalGrandTotal,
      status: orderData.status || "pending_verification",
      deliveryAddress: orderData.deliveryAddress || "Vizag Delivery Address",
      paymentMethod: orderData.paymentMethod || "Cash on Delivery",
      specialInstructions: orderData.specialInstructions || "",
      fulfillmentTier: orderData.fulfillmentTier || "general_order",
      scheduledDeliveryTime: orderData.scheduledDeliveryTime || new Date().toISOString(),
      userId: matchedUser?.id || orderData.userId,
      userOrderNumber,
      rewardApplied: orderData.rewardApplied ?? rewardResult.rewardApplied,
      rewardTitle: orderData.rewardTitle ?? rewardResult.rewardTitle,
      rewardDetails: orderData.rewardDetails ?? rewardResult.rewardDetails,
      rewardDiscountInr: orderData.rewardDiscountInr ?? rewardResult.rewardDiscountInr,
      verificationLogs: [],
      notificationLogs: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Auto log initial notification
    const initialNotif: CustomerNotificationLog = {
      id: `notif-${Date.now()}`,
      orderId: newOrder.id,
      customerName: newOrder.customerName,
      customerPhone: newOrder.customerPhone,
      status: newOrder.status,
      message: `Your order #${newOrder.id} has been submitted to Bella Ciao SeaFooods! We are confirming fresh stock.`,
      sentAt: new Date().toISOString(),
      channel: "WhatsApp",
    };
    newOrder.notificationLogs.push(initialNotif);
    this.notificationLogs.unshift(initialNotif);

    this.orders.unshift(newOrder);
    return newOrder;
  }

  updateOrderStatus(orderId: string, status: Order['status'], customNote?: string): Order | undefined {
    const order = this.getOrderById(orderId);
    if (!order) return undefined;

    order.status = status;
    order.updatedAt = new Date().toISOString();

    // Customer Status Notifications logic - use status-specific notification message
    const notificationText = getStatusNotificationMessage(order, status, customNote, this.pricingConfig);

    const notif: CustomerNotificationLog = {
      id: `notif-${Date.now()}`,
      orderId: order.id,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      status,
      message: notificationText,
      sentAt: new Date().toISOString(),
      channel: "WhatsApp",
    };

    order.notificationLogs.unshift(notif);
    this.notificationLogs.unshift(notif);

    return order;
  }

  updateOrderDetails(orderId: string, updates: Partial<Order>): Order | undefined {
    const idx = this.orders.findIndex(o => o.id === orderId);
    if (idx === -1) return undefined;
    this.orders[idx] = {
      ...this.orders[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.orders[idx];
  }

  deleteOrder(orderId: string): boolean {
    const initialLen = this.orders.length;
    this.orders = this.orders.filter(o => o.id !== orderId);
    this.notificationLogs = this.notificationLogs.filter(n => n.orderId !== orderId);
    return this.orders.length < initialLen;
  }

  // Delivery Areas & Matrix
  getDeliveryAreas(): DeliveryArea[] {
    return this.deliveryAreas;
  }

  getPricingConfig(): GlobalDeliveryPricingConfig {
    return this.pricingConfig;
  }

  // Reward Config CRUD
  getRewardConfig(): RewardConfig {
    return this.rewardConfig;
  }

  updateRewardConfig(updates: Partial<RewardConfig>): RewardConfig {
    this.rewardConfig = {
      ...this.rewardConfig,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.rewardConfig;
  }

  getStoreSettings(): { instagramUrl: string } {
    return this.storeSettings;
  }

  updateStoreSettings(updates: { instagramUrl?: string }): { instagramUrl: string } {
    if (updates.instagramUrl !== undefined) {
      this.storeSettings = {
        ...this.storeSettings,
        instagramUrl: normalizeInstagramInput(updates.instagramUrl),
      };
    }
    return this.storeSettings;
  }

  // User Auth & Profile Tracking
  registerUser(phone: string, password: string, name?: string, address?: string): { user?: UserAccount; error?: string } {
    const normPhone = normalizePhone(phone);
    if (normPhone.length < 10) return { error: 'Please enter a valid 10-digit phone number.' };
    if (password.length < 4) return { error: 'Password must be at least 4 characters.' };
    if (this.users.some((u) => u.phone === normPhone)) {
      return { error: 'An account with this phone number already exists. Please login.' };
    }
    const now = new Date().toISOString();
    const record: StoredUserRecord = {
      id: `usr-${Date.now().toString(36)}`,
      phone: normPhone,
      passwordHash: hashPassword(password),
      name: name?.trim() || '',
      address: address?.trim() || 'Others / Custom Area',
      orderCount: 0,
      createdAt: now,
    };
    this.users.push(record);
    const { passwordHash: _omit, ...publicUser } = record;
    void _omit;
    return { user: publicUser };
  }

  loginUser(phone: string, password: string, address?: string): { user?: UserAccount; error?: string } {
    const normPhone = normalizePhone(phone);
    const found = this.users.find((u) => u.phone === normPhone);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return { error: 'Invalid phone number or password.' };
    }
    if (address !== undefined) {
      found.address = address.trim() || 'Others / Custom Area';
    } else if (!found.address || !found.address.trim()) {
      found.address = 'Others / Custom Area';
    }
    const { passwordHash: _omit, ...publicUser } = found;
    void _omit;
    return { user: publicUser };
  }

  getUserByIdOrPhone(userId?: string, phone?: string): UserAccount | undefined {
    const norm = phone ? normalizePhone(phone) : '';
    const found =
      (userId && this.users.find((u) => u.id === userId)) ||
      (norm ? this.users.find((u) => u.phone === norm) : undefined);
    if (!found) return undefined;
    return {
      id: found.id,
      phone: found.phone,
      name: found.name,
      address: found.address,
      orderCount: found.orderCount,
      createdAt: found.createdAt,
    };
  }

  getAllUsers(): UserAccount[] {
    return this.users
      .map((u) => {
        const normPhone = normalizePhone(u.phone);
        const matchingOrders = this.orders.filter(
          (o) => o.userId === u.id || normalizePhone(o.customerPhone) === normPhone
        );
        const deliveredOrdersCount = matchingOrders.filter((o) => {
          const st = String(o.status || '').trim().toLowerCase();
          return st === 'delivered' || st === 'completed';
        }).length;
        const latestOrder = matchingOrders[0];
        return {
          id: u.id,
          phone: u.phone,
          name: (u.name && u.name.trim()) || latestOrder?.customerName || '',
          address: (u.address && u.address.trim()) || latestOrder?.deliveryAddress || 'Others / Custom Area',
          orderCount: deliveredOrdersCount,
          createdAt: u.createdAt,
          lastOrderAt: latestOrder?.createdAt,
        };
      })
      .sort((a, b) => b.orderCount - a.orderCount || b.createdAt.localeCompare(a.createdAt));
  }

  updateUserProfile(
    userId: string | undefined,
    updates: { name?: string; address?: string; newPassword?: string; phone?: string }
  ): UserAccount | undefined {
    const norm = updates.phone ? normalizePhone(updates.phone) : '';
    const found =
      (userId && this.users.find((u) => u.id === userId)) ||
      (norm ? this.users.find((u) => normalizePhone(u.phone) === norm) : undefined);
    if (!found) return undefined;
    if (updates.name !== undefined) found.name = updates.name.trim();
    if (updates.address !== undefined) found.address = updates.address.trim() || 'Others / Custom Area';
    if (updates.newPassword && updates.newPassword.length >= 4) {
      found.passwordHash = hashPassword(updates.newPassword);
    }
    const { passwordHash: _omit, ...publicUser } = found;
    void _omit;
    return publicUser;
  }

  addDeliveryArea(areaData: { name: string; distanceKm: number; fee?: number; perKmRate?: number; isBaseZone?: boolean }): DeliveryArea {
    const distance = Number(areaData.distanceKm);
    const newArea: DeliveryArea = {
      id: `zone-${Date.now().toString(36)}`,
      name: areaData.name,
      distanceKm: distance,
      fee: areaData.fee !== undefined ? Number(areaData.fee) : Math.round(distance * this.pricingConfig.perKmFee),
      perKmRate: areaData.perKmRate || this.pricingConfig.perKmFee,
      isBaseZone: Boolean(areaData.isBaseZone),
    };
    this.deliveryAreas.push(newArea);
    this.deliveryAreas.sort((a, b) => a.distanceKm - b.distanceKm);
    return newArea;
  }

  updateDeliveryArea(id: string, updates: Partial<DeliveryArea>): DeliveryArea | undefined {
    const idx = this.deliveryAreas.findIndex(a => a.id === id);
    if (idx === -1) return undefined;
    const current = this.deliveryAreas[idx];
    const newDistance = updates.distanceKm !== undefined ? Number(updates.distanceKm) : current.distanceKm;
    let newFee = updates.fee !== undefined ? Number(updates.fee) : current.fee;
    if (updates.distanceKm !== undefined && updates.fee === undefined && !current.isBaseZone) {
      newFee = Math.round(newDistance * this.pricingConfig.perKmFee);
    }
    this.deliveryAreas[idx] = {
      ...current,
      ...updates,
      distanceKm: newDistance,
      fee: newFee,
    };
    this.deliveryAreas.sort((a, b) => a.distanceKm - b.distanceKm);
    return this.deliveryAreas[idx];
  }

  deleteDeliveryArea(id: string): boolean {
    const initialLen = this.deliveryAreas.length;
    this.deliveryAreas = this.deliveryAreas.filter(a => a.id !== id);
    return this.deliveryAreas.length < initialLen;
  }

  updatePricingConfig(config: Partial<GlobalDeliveryPricingConfig>): GlobalDeliveryPricingConfig {
    this.pricingConfig = { ...this.pricingConfig, ...config };
    // Recalculate fees across all zones using clean per-kilometer charge rate
    this.deliveryAreas = this.deliveryAreas.map(area => {
      if (area.isBaseZone || area.distanceKm === 0) {
        return { ...area, fee: 0, perKmRate: 0 };
      }
      const calculatedFee = this.pricingConfig.baseFee > 0
        ? Math.max(this.pricingConfig.baseFee, Math.round(area.distanceKm * this.pricingConfig.perKmFee))
        : Math.round(area.distanceKm * this.pricingConfig.perKmFee);

      return {
        ...area,
        fee: calculatedFee,
        perKmRate: this.pricingConfig.perKmFee,
      };
    });
    return this.pricingConfig;
  }

  // Notification Logs
  getNotificationLogs(): CustomerNotificationLog[] {
    return this.notificationLogs;
  }

  // Analytics Computation
  getAnalyticsSummary(): AnalyticsSummary {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - 7);
    const startOfMonth = new Date(startOfToday);
    startOfMonth.setDate(startOfToday.getDate() - 30);

    let todaysOrdersCount = 0;
    let weeklyOrdersCount = 0;
    let monthlyOrdersCount = 0;

    let todaysSalesUSD = 0;
    let weeklySalesUSD = 0;
    let monthlySalesUSD = 0;
    let totalSalesUSD = 0;

    let todaysRevenueUSD = 0;
    let weeklyRevenueUSD = 0;
    let monthlyRevenueUSD = 0;
    let totalRevenueUSD = 0;

    this.orders.forEach(o => {
      const createdAt = o.createdAt || new Date().toISOString();
      const orderDate = new Date(createdAt);
      const isToday = orderDate >= startOfToday;
      const isWeek = orderDate >= startOfWeek;
      const isMonth = orderDate >= startOfMonth;
      const grandTotal = typeof o.grandTotal === 'number' ? o.grandTotal : 0;
      const isCancelled = o.status === 'cancelled';
      const isDelivered = o.status === 'delivered';

      if (!isCancelled) {
        totalSalesUSD += grandTotal;

        if (isToday) {
          todaysOrdersCount += 1;
          todaysSalesUSD += grandTotal;
        }
        if (isWeek) {
          weeklyOrdersCount += 1;
          weeklySalesUSD += grandTotal;
        }
        if (isMonth) {
          monthlyOrdersCount += 1;
          monthlySalesUSD += grandTotal;
        }
      }

      if (isDelivered) {
        totalRevenueUSD += grandTotal;
        if (isToday) todaysRevenueUSD += grandTotal;
        if (isWeek) weeklyRevenueUSD += grandTotal;
        if (isMonth) monthlyRevenueUSD += grandTotal;
      }
    });

    // Generate daily chart breakdown for past 7 days using local calendar days
    const dailyRevenueChart: { day: string; revenue: number; sales: number; orders: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(startOfToday);
      dayStart.setDate(startOfToday.getDate() - i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayStart.getDate() + 1);

      const dayLabel = dayStart.toLocaleDateString('en-US', { weekday: 'short' });

      const dayOrders = this.orders.filter(o => {
        const d = new Date(o.createdAt || '');
        return d >= dayStart && d < dayEnd && o.status !== 'cancelled';
      });
      const daySalesUSD = dayOrders.reduce((sum, o) => sum + (typeof o.grandTotal === 'number' ? o.grandTotal : 0), 0);

      const dayDeliveredOrders = dayOrders.filter(o => o.status === 'delivered');
      const dayRevUSD = dayDeliveredOrders.reduce((sum, o) => sum + (typeof o.grandTotal === 'number' ? o.grandTotal : 0), 0);

      dailyRevenueChart.push({
        day: dayLabel,
        revenue: Math.round(dayRevUSD * USD_TO_INR),
        sales: Math.round(daySalesUSD * USD_TO_INR),
        orders: dayOrders.length,
      });
    }

    return {
      todaysOrdersCount,
      weeklyOrdersCount,
      monthlyOrdersCount,
      todaysSalesINR: Math.round(todaysSalesUSD * USD_TO_INR),
      weeklySalesINR: Math.round(weeklySalesUSD * USD_TO_INR),
      monthlySalesINR: Math.round(monthlySalesUSD * USD_TO_INR),
      totalSalesINR: Math.round(totalSalesUSD * USD_TO_INR),
      todaysRevenueINR: Math.round(todaysRevenueUSD * USD_TO_INR),
      weeklyRevenueINR: Math.round(weeklyRevenueUSD * USD_TO_INR),
      monthlyRevenueINR: Math.round(monthlyRevenueUSD * USD_TO_INR),
      totalRevenueINR: Math.round(totalRevenueUSD * USD_TO_INR),
      totalOrdersCount: this.orders.filter(o => o.status !== 'cancelled').length,
      activeProductsCount: this.products.filter(p => p.isInStock).length,
      todaysSpecialCount: this.products.filter(p => p.isTodaysSpecial).length,
      outOfStockCount: this.products.filter(p => !p.isInStock).length,
      dailyRevenueChart,
    };
  }
}

// Global DB instance (shared across Next.js route bundles)
const globalForAdminDb = globalThis as unknown as { __bellaCiaoAdminDb?: Database };
if (
  globalForAdminDb.__bellaCiaoAdminDb &&
  (typeof globalForAdminDb.__bellaCiaoAdminDb.updateRewardConfig !== 'function' ||
    typeof globalForAdminDb.__bellaCiaoAdminDb.getStoreSettings !== 'function')
) {
  globalForAdminDb.__bellaCiaoAdminDb = new Database();
}
export const db = globalForAdminDb.__bellaCiaoAdminDb ?? (globalForAdminDb.__bellaCiaoAdminDb = new Database());
