import { NextResponse } from 'next/server';
import { d1DbService } from '../../lib/d1-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const areas = await d1DbService.getDeliveryAreas();
    const config = await d1DbService.getPricingConfig();
    return NextResponse.json({ areas, config });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch delivery zones', details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || body.distanceKm === undefined) {
      return NextResponse.json({ error: 'Area name and distanceKm are required' }, { status: 400 });
    }

    await d1DbService.addDeliveryArea(body);

    const areas = await d1DbService.getDeliveryAreas();
    const config = await d1DbService.getPricingConfig();

    return NextResponse.json({
      areas,
      config,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to add delivery zone', details: String(error) },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();

    if (body.pricingConfigUpdates) {
      await d1DbService.updatePricingConfig(body.pricingConfigUpdates);
    }

    if (body.zoneId && body.zoneUpdates) {
      await d1DbService.updateDeliveryArea(body.zoneId, body.zoneUpdates);
    }

    const areas = await d1DbService.getDeliveryAreas();
    const config = await d1DbService.getPricingConfig();

    return NextResponse.json({
      areas,
      config,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update delivery zones', details: String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Zone ID parameter is required' }, { status: 400 });
    }

    await d1DbService.deleteDeliveryArea(id);

    const areas = await d1DbService.getDeliveryAreas();
    const config = await d1DbService.getPricingConfig();

    return NextResponse.json({
      success: true,
      areas,
      config,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete delivery zone', details: String(error) },
      { status: 500 }
    );
  }
}

