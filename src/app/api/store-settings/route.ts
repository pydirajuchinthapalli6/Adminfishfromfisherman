import { NextResponse } from 'next/server';
import { d1DbService } from '../../lib/d1-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const settings = await d1DbService.getStoreSettings();
    return NextResponse.json(settings, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const updated = await d1DbService.updateStoreSettings({
      instagramUrl: typeof body?.instagramUrl === 'string' ? body.instagramUrl : '',
    });
    return NextResponse.json({ success: true, ...updated });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
