import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyChariPayWebhook } from '@/lib/charipay';
import { markOrderPaid } from '@/lib/orders';
import { recordChariPayPayouts } from '@/lib/payouts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject {
  return value && typeof value === 'object' ? (value as JsonObject) : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export async function POST(request: Request) {
  const secret = process.env.CHARIPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'webhook_not_configured' }, { status: 400 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-chari-signature');
  const timestamp = request.headers.get('x-chari-timestamp');

  if (!verifyChariPayWebhook(rawBody, signature, timestamp, secret)) {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 400 });
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const root = asObject(parsed);
  const data = asObject(root.data ?? root.payload);
  const metadata = asObject(data.metadata ?? root.metadata);

  const eventType = (
    asString(root.type) ||
    asString(root.eventType) ||
    asString(root.event) ||
    asString(request.headers.get('chari-event-type'))
  ).toLowerCase();
  const eventId =
    asString(request.headers.get('chari-event-id')) || asString(root.eventId) || asString(root.id);
  const orderId =
    asString(metadata.orderId) || asString(data.orderId) || asString(root.orderId);
  const sessionId =
    asString(data.sessionId) ||
    asString(data.paymentSessionId) ||
    asString(root.sessionId);

  let order = orderId
    ? await prisma.order.findUnique({ where: { id: orderId }, select: { id: true, status: true } })
    : null;

  if (!order && sessionId) {
    order = await prisma.order.findFirst({
      where: { charipaySessionId: sessionId },
      select: { id: true, status: true }
    });
  }

  if (eventId) {
    try {
      await prisma.webhookEvent.create({
        data: {
          provider: 'CHARIPAY',
          eventId,
          eventType: eventType || null,
          orderId: order?.id ?? null
        }
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        return NextResponse.json({ received: true, duplicate: true });
      }
      throw error;
    }
  }

  if (!order) {
    console.warn('ChariPay webhook without matching order', eventType, eventId, sessionId);
    return NextResponse.json({ received: true });
  }

  if (eventType === 'payment.succeeded' || eventType === 'order.paid') {
    await markOrderPaid(order.id);
    await recordChariPayPayouts(order.id);
  }

  if (eventType === 'payment.failed') {
    await prisma.order.updateMany({
      where: { id: order.id, status: 'PENDING' },
      data: { status: 'CANCELLED' }
    });
  }

  return NextResponse.json({ received: true });
}
