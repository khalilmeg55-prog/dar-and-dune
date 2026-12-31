import { NextResponse } from 'next/server';
import { parseCart } from '@/lib/cart';
import { validateCart } from '@/lib/orders';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.items)) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const lines = parseCart(JSON.stringify(body.items));
  const result = await validateCart(lines);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    items: result.items,
    subtotalCents: result.subtotalCents
  });
}
