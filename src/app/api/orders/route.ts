import { NextResponse } from 'next/server';
import { d1DbService } from '../../lib/d1-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const orders = await d1DbService.getOrders();
    return NextResponse.json(orders);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch orders', details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const createdOrder = await d1DbService.createOrder(body);
    return NextResponse.json(createdOrder, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create order', details: String(error) },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { orderId, id, status, customNote, items, itemsTotal, deliveryFee, grandTotal, deliveryAddress, specialInstructions } = body;
    const resolvedOrderId = orderId || id;

    if (!resolvedOrderId) {
      return NextResponse.json(
        { error: 'orderId parameter is required' },
        { status: 400 }
      );
    }

    if (items || deliveryAddress !== undefined || grandTotal !== undefined || specialInstructions !== undefined) {
      const updatedDetails = await d1DbService.updateOrderDetails(resolvedOrderId, {
        ...(items ? { items } : {}),
        ...(itemsTotal !== undefined ? { itemsTotal: Number(itemsTotal) } : {}),
        ...(deliveryFee !== undefined ? { deliveryFee: Number(deliveryFee) } : {}),
        ...(grandTotal !== undefined ? { grandTotal: Number(grandTotal) } : {}),
        ...(deliveryAddress !== undefined ? { deliveryAddress } : {}),
        ...(specialInstructions !== undefined ? { specialInstructions } : {}),
        ...(status ? { status } : {}),
      });
      if (!updatedDetails) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json(updatedDetails);
    }

    if (!status) {
      return NextResponse.json(
        { error: 'orderId and status parameters are required' },
        { status: 400 }
      );
    }

    const updatedOrder = await d1DbService.updateOrderStatus(resolvedOrderId, status, customNote);
    if (!updatedOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json(updatedOrder);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update order', details: String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Order ID parameter is required' }, { status: 400 });
    }

    const success = await d1DbService.deleteOrder(id);
    if (!success) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete order', details: String(error) },
      { status: 500 }
    );
  }
}

