import { Order, OrderStatus, USD_TO_INR, GlobalDeliveryPricingConfig } from '../types';

/**
 * Calculates weight-slab based fee for cutting or packaging.
 * Formula:
 * - If z % x === 0: (z // x) * y
 * - Else: ((z // x) + 1) * y
 * - If z // x === 0 (0 < z < x): y rupees
 */
export function calculateSlabFee(
  quantityKg: number,
  slabKg: number = 2,
  pricePerSlab: number = 20
): number {
  if (!quantityKg || quantityKg <= 0 || !pricePerSlab || pricePerSlab <= 0) return 0;
  const x = slabKg > 0 ? slabKg : 2;
  const slabs = quantityKg % x === 0 ? Math.floor(quantityKg / x) : Math.floor(quantityKg / x) + 1;
  return slabs * pricePerSlab;
}

/**
 * Returns clean, status-specific notification message without emoji symbols that cause corrupted '' characters.
 */
export function getStatusNotificationMessage(
  order: Order,
  status: OrderStatus,
  customNote?: string,
  config?: Partial<GlobalDeliveryPricingConfig>
): string {
  const slabKg = config?.weightSlabKg || 2;
  const cutPrice = config?.cuttingFeePerSlab ?? 20;
  const icePrice = config?.packagingIceFeePerSlab ?? 40;
  const normalPrice = config?.packagingNormalFeePerSlab ?? 20;

  const itemsTotalINR = Math.round((order.itemsTotal || 0) * USD_TO_INR);
  const totalProcessing = (order.items || []).reduce(
    (s, i) => s + (i.processingType === "cut" ? calculateSlabFee(i.quantityKg, slabKg, cutPrice) : 0),
    0
  );
  const totalPackaging = (order.items || []).reduce(
    (s, i) =>
      s +
      (i.packagingType === "ice"
        ? calculateSlabFee(i.quantityKg, slabKg, icePrice)
        : calculateSlabFee(i.quantityKg, slabKg, normalPrice)),
    0
  );

  const deliveryFeeINR = Math.round((order.deliveryFee || 0) * USD_TO_INR);
  const calculatedGrandTotal = itemsTotalINR + totalProcessing + totalPackaging + deliveryFeeINR;
  const storedGrandTotal = Math.round((order.grandTotal || 0) * USD_TO_INR);
  const grandTotalINR = Math.max(calculatedGrandTotal, storedGrandTotal);
  const formattedAmount = `₹${grandTotalINR.toLocaleString("en-IN")}`;

  switch (status) {
    case "accepted":
      return `*BELLA CIAO SEAFOOODS — ORDER ACCEPTED*\n\nHello ${order.customerName},\n\nYour order #${order.id} has been ACCEPTED and is now being prepared for dispatch.\n\n• *Order ID:* #${order.id}\n• *Total Amount:* ${formattedAmount} (${order.paymentMethod})\n• *Delivery Address:* ${order.deliveryAddress}\n\nThank you for ordering with Bella Ciao SeaFooods!`;

    case "out_for_delivery":
      return `*BELLA CIAO SEAFOOODS — OUT FOR DELIVERY*\n\nHello ${order.customerName},\n\nYour order #${order.id} is OUT FOR DELIVERY and on its way to your location.\n\n• *Order ID:* #${order.id}\n• *Total Amount:* ${formattedAmount} (${order.paymentMethod})\n• *Delivery Address:* ${order.deliveryAddress}\n\nPlease ensure someone is available at the delivery address.`;

    case "delivered":
      return `*BELLA CIAO SEAFOOODS — ORDER DELIVERED*\n\nHello ${order.customerName},\n\nYour order #${order.id} has been DELIVERED successfully!\n\n• *Order ID:* #${order.id}\n• *Total Amount:* ${formattedAmount}\n• *Delivery Address:* ${order.deliveryAddress}\n\nThank you for choosing Bella Ciao SeaFooods!`;

    case "cancelled":
      return `*BELLA CIAO SEAFOOODS — ORDER CANCELLED*\n\nHello ${order.customerName},\n\nYour order #${order.id} has been CANCELLED.\n${customNote ? `Reason / Note: ${customNote}` : 'If you have any questions, please contact our support team.'}\n\n• *Order ID:* #${order.id}`;

    default:
      return `*BELLA CIAO SEAFOOODS — ORDER UPDATE*\n\nHello ${order.customerName},\n\nYour order #${order.id} status has been updated to: ${status.toUpperCase().replace(/_/g, " ")}.`;
  }
}

/**
 * Returns full pin-to-pin order details message (for full receipt sharing), without emojis that cause corrupted '' characters.
 */
export function generateFullPinToPinWhatsAppText(
  order: Order,
  targetStatus?: OrderStatus,
  config?: Partial<GlobalDeliveryPricingConfig>
): string {
  const currentStatus = targetStatus || order.status;
  const dateStr = new Date(order.createdAt || Date.now()).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const slabKg = config?.weightSlabKg || 2;
  const cutPrice = config?.cuttingFeePerSlab ?? 20;
  const icePrice = config?.packagingIceFeePerSlab ?? 40;
  const normalPrice = config?.packagingNormalFeePerSlab ?? 20;

  let msg = `*BELLA CIAO SEAFOOODS — ORDER DETAILS*\n\n`;
  msg += `*Customer Details:*\n`;
  msg += `• *Name:* ${order.customerName}\n`;
  msg += `• *Phone:* ${order.customerPhone}\n`;
  msg += `• *Delivery Area:* ${order.deliveryDistanceKm} KM from Fishing Harbour Depot\n`;
  msg += `• *Delivery Address:* ${order.deliveryAddress}\n\n`;
  msg += `*Order ID:* #${order.id}\n`;
  msg += `*Status:* ${currentStatus.toUpperCase().replace(/_/g, " ")}\n`;
  msg += `*Date & Time:* ${dateStr}\n\n`;

  msg += `*Order Details:*\n`;
  msg += `----------------------------------------\n`;

  let totalProcessingFeeINR = 0;
  let totalPackagingFeeINR = 0;

  (order.items || []).forEach((item, index) => {
    const inrRate = Math.round(item.pricePerKg * USD_TO_INR);
    const processingFee = item.processingType === "cut"
      ? calculateSlabFee(item.quantityKg, slabKg, cutPrice)
      : 0;
    const packagingFee = item.packagingType === "ice"
      ? calculateSlabFee(item.quantityKg, slabKg, icePrice)
      : calculateSlabFee(item.quantityKg, slabKg, normalPrice);

    totalProcessingFeeINR += processingFee;
    totalPackagingFeeINR += packagingFee;

    const processingStr = item.processingType === "cut"
      ? `Cut into Curry/Steak Pieces (+₹${processingFee})`
      : "Whole Fresh Fish (Free)";
    const packagingStr = item.packagingType === "ice"
      ? `Packed with Thermal Ice (+₹${packagingFee})`
      : `Normal Eco Packaging (+₹${packagingFee})`;

    msg += `${index + 1}. *${item.productName}*\n`;
    msg += `   • Quantity: ${item.quantityKg} KG\n`;
    msg += `   • Catch Rate: ₹${inrRate.toLocaleString("en-IN")} / KG\n`;
    msg += `   • Processing: ${processingStr}\n`;
    msg += `   • Packaging: ${packagingStr}\n\n`;
  });

  const itemsTotalINR = Math.round((order.itemsTotal || 0) * USD_TO_INR);
  const deliveryFeeINR = Math.round((order.deliveryFee || 0) * USD_TO_INR);
  const rewardDiscountINR = order.rewardApplied ? Math.round(order.rewardDiscountInr || 0) : 0;
  const calculatedGrandTotal = Math.max(0, itemsTotalINR + totalProcessingFeeINR + totalPackagingFeeINR + deliveryFeeINR - rewardDiscountINR);
  const storedGrandTotal = Math.round((order.grandTotal || 0) * USD_TO_INR);
  const grandTotalINR = order.rewardApplied ? storedGrandTotal || calculatedGrandTotal : Math.max(calculatedGrandTotal, storedGrandTotal);

  msg += `----------------------------------------\n`;
  msg += `*Bill Summary:*\n`;
  msg += `• *Fish Amount:* ₹${itemsTotalINR.toLocaleString("en-IN")}\n`;
  msg += `• *Processing Price:* ${totalProcessingFeeINR === 0 ? "Free (₹0)" : `₹${totalProcessingFeeINR.toLocaleString("en-IN")}`}\n`;
  msg += `• *Packing Price:* ₹${totalPackagingFeeINR.toLocaleString("en-IN")}\n`;
  msg += `• *Delivery Price:* ${deliveryFeeINR === 0 ? "Free" : `₹${deliveryFeeINR.toLocaleString("en-IN")}`}\n`;
  if (order.rewardApplied) {
    msg += `• *Loyalty Reward:* ${order.rewardTitle || "Milestone Reward"} (${rewardDiscountINR > 0 ? `-₹${rewardDiscountINR.toLocaleString("en-IN")}` : (order.rewardDetails || "Complimentary Item")})\n`;
  }
  msg += `• *TOTAL AMOUNT:* *₹${grandTotalINR.toLocaleString("en-IN")}*\n\n`;
  msg += `*Payment Method:* ${order.paymentMethod}\n\n`;

  if (order.specialInstructions && order.specialInstructions.trim()) {
    msg += `*Special Instructions:*\n${order.specialInstructions}\n\n`;
  }

  msg += `Thank you for ordering with Bella Ciao SeaFooods!`;
  return msg;
}
