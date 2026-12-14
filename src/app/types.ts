// ===== Types aligned with Customer Portal (userpage) =====

export type CanonicalCategoryId =
  | 'fresh-catch'
  | 'sea-fish'
  | 'crabs'
  | 'prawns'
  | 'dry-fish';

export type ProductCategory =
  | CanonicalCategoryId
  | 'marine-fish'
  | 'freshwater-fish'
  | 'fillets-steaks'
  | 'lobsters'
  | 'fish'
  | 'special';

export interface ProductRecipeStep {
  title: string;
  detail: string;
  durationSec: number;
}

export interface ProductRecipe {
  dishTitle: string;
  prepTime: string;
  cookTime: string;
  bestFor: string;
  ingredients: string[];
  steps: ProductRecipeStep[];
}

export const USERPAGE_CATEGORIES: { id: CanonicalCategoryId; label: string }[] = [
  { id: 'fresh-catch', label: 'Fresh Catch' },
  { id: 'sea-fish', label: 'Sea Fish' },
  { id: 'crabs', label: 'Crabs' },
  { id: 'prawns', label: 'Prawns' },
  { id: 'dry-fish', label: 'Dry Fish' },
];

export function normalizeCategoryId(cat?: string): CanonicalCategoryId {
  switch (cat) {
    case 'fresh-catch':
      return 'fresh-catch';
    case 'crabs':
      return 'crabs';
    case 'prawns':
      return 'prawns';
    case 'dry-fish':
      return 'dry-fish';
    case 'sea-fish':
    case 'marine-fish':
    case 'freshwater-fish':
    case 'fillets-steaks':
    case 'lobsters':
    case 'fish':
    case 'special':
    default:
      return 'sea-fish';
  }
}

export interface Product {
  id: string;
  name: string;
  description: string;
  matter?: string;
  tag?: string;
  pricePerKg: number;
  stockKg?: number;
  isInStock: boolean;
  isTodaysSpecial: boolean;
  category: ProductCategory;
  image?: string;
  videoUrl?: string;
  recipe?: ProductRecipe;
  updatedAt?: string;
}

export type ProcessingType = 'whole' | 'cut';
export type PackagingType = 'ice' | 'normal';

export type FulfillmentTier = 'late_booking' | 'fresh_tuna' | 'general_order';

export type OrderStatus =
  | 'pending_verification'
  | 'accepted'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  productName: string;
  quantityKg: number;
  pricePerKg: number;
  processingType: ProcessingType;
  packagingType: PackagingType;
}

export interface CustomerNotificationLog {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  message: string;
  sentAt: string;
  channel: 'WhatsApp' | 'SMS';
}

export interface VerificationLogEntry {
  id: string;
  adminName: string;
  status: 'verified' | 'failed_contact' | 'rejected';
  notes: string;
  loggedAt: string;
}

export interface UserAccount {
  id: string;
  phone: string;
  name?: string;
  address?: string;
  orderCount: number;
  createdAt: string;
  lastOrderAt?: string;
}

export interface RewardConfig {
  enabled: boolean;
  orderInterval: number;
  title: string;
  description: string;
  discountType: 'percentage' | 'flat' | 'free_item';
  discountValue: number;
  rewardItemId?: string;
  rewardItemName?: string;
  rewardItemQuantity?: string;
  rewardItemImage?: string;
  offerBadge?: string;
  updatedAt?: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  itemsTotal: number;
  deliveryDistanceKm: number;
  deliveryFee: number;
  grandTotal: number;
  status: OrderStatus;
  deliveryAddress: string;
  paymentMethod: string;
  specialInstructions?: string;
  fulfillmentTier: FulfillmentTier;
  scheduledDeliveryTime: string;
  userId?: string;
  userOrderNumber?: number;
  rewardApplied?: boolean;
  rewardTitle?: string;
  rewardDetails?: string;
  rewardDiscountInr?: number;
  verificationLogs: VerificationLogEntry[];
  notificationLogs: CustomerNotificationLog[];
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryArea {
  id: string;
  name: string;
  distanceKm: number;
  fee: number;
  perKmRate: number;
  isBaseZone?: boolean;
}

export interface GlobalDeliveryPricingConfig {
  portName: string;
  baseKm: number;
  baseFee: number;
  perKmFee: number;
  minimumOrderValueFreeDelivery: number;
  // Weight Slabs for Cutting & Packaging Fees (x kg = y rupees)
  weightSlabKg: number;
  cuttingFeePerSlab: number;
  packagingIceFeePerSlab: number;
  packagingNormalFeePerSlab: number;
}

export interface AnalyticsSummary {
  todaysOrdersCount: number;
  weeklyOrdersCount: number;
  monthlyOrdersCount: number;
  todaysSalesINR: number;
  weeklySalesINR: number;
  monthlySalesINR: number;
  totalSalesINR: number;
  todaysRevenueINR: number;
  weeklyRevenueINR: number;
  monthlyRevenueINR: number;
  totalRevenueINR: number;
  totalOrdersCount: number;
  activeProductsCount: number;
  todaysSpecialCount: number;
  outOfStockCount: number;
  dailyRevenueChart: { day: string; revenue: number; sales: number; orders: number }[];
}

export const USD_TO_INR = 83;

export function formatINR(usdAmount: number): string {
  const inrAmount = Math.round(usdAmount * USD_TO_INR);
  return `₹${inrAmount.toLocaleString('en-IN')}`;
}

export function formatINRRaw(inrAmount: number): string {
  return `₹${Math.round(inrAmount).toLocaleString('en-IN')}`;
}
