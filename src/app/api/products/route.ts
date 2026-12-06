import { NextResponse } from 'next/server';
import { d1DbService } from '../../lib/d1-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const products = await d1DbService.getProducts();
    return NextResponse.json(products, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch products', details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || body.pricePerKg === undefined) {
      return NextResponse.json(
        { error: 'Product name and price per kg are required' },
        { status: 400 }
      );
    }

    const newProd = await d1DbService.addProduct({
      name: body.name,
      description: body.description || '',
      matter: body.matter || '',
      tag: body.tag || '',
      pricePerKg: Number(body.pricePerKg),
      stockKg: Number(body.stockKg || 0),
      isInStock: body.isInStock !== undefined ? Boolean(body.isInStock) : true,
      isTodaysSpecial: Boolean(body.isTodaysSpecial),
      category: body.category || 'marine-fish',
      image: body.image || '/images/fish.png',
      videoUrl: body.videoUrl || '',
      recipe: body.recipe || undefined,
    });

    return NextResponse.json(newProd, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create product', details: String(error) },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    const updated = await d1DbService.updateProduct(body.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update product', details: String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Product ID parameter is required' }, { status: 400 });
    }

    const success = await d1DbService.deleteProduct(id);
    if (!success) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete product', details: String(error) },
      { status: 500 }
    );
  }
}

