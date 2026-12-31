import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { markOrderPaid } from '@/lib/orders';
import { demoPaymentsAllowed, selectedPaymentProvider } from '@/lib/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (selectedPaymentProvider() !== 'DEMO' || !demoPaymentsAllowed()) {
    return NextResponse.json({ error: 'disabled' }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as { orderId?: unknown } | null;
  const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
  if (!orderId) return NextResponse.json({ error: 'invalid' }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, paymentProvider: true }
  });

  if (!order) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (order.paymentProvider && order.paymentProvider !== 'DEMO') {
    return NextResponse.json({ error: 'disabled' }, { status: 400 });
  }
  if (order.status !== 'PENDING') {
    return NextResponse.json({ ok: true, status: order.status });
  }

  const paid = await markOrderPaid(order.id);
  return NextResponse.json({ ok: true, status: paid?.status ?? 'PAID' });
}
