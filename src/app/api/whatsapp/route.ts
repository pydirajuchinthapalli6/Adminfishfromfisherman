import { NextResponse } from 'next/server';
import { d1DbService } from '../../lib/d1-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const logs = await d1DbService.getNotificationLogs();
    return NextResponse.json(logs);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch notification logs', details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { orderId, customMessage, phone } = body;

    let recipientName = "Valued Customer";
    let recipientPhone = phone || "+91 99999 99999";
    let orderStatus = "accepted";

    if (orderId && orderId !== 'general') {
      const orders = await d1DbService.getOrders();
      const order = orders.find(o => o.id === orderId);
      if (order) {
        recipientName = order.customerName || recipientName;
        recipientPhone = phone || order.customerPhone || recipientPhone;
        orderStatus = order.status || orderStatus;
      }
    }

    const logEntry = {
      id: `notif-${Date.now()}`,
      orderId: orderId || 'general',
      customerName: recipientName,
      customerPhone: recipientPhone,
      status: orderStatus as any,
      message: customMessage || `Update regarding your Bella Ciao SeaFooods order.`,
      sentAt: new Date().toISOString(),
      channel: 'WhatsApp' as const,
    };

    await d1DbService.addNotificationLog(logEntry);

    // Build WhatsApp URL preview for quick trigger
    const encodedText = encodeURIComponent(logEntry.message);
    const cleanPhone = recipientPhone.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedText}`;

    return NextResponse.json({
      success: true,
      log: logEntry,
      whatsappUrl,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to dispatch notification', details: String(error) },
      { status: 500 }
    );
  }
}
