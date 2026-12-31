import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { markOrderPaid } from '@/lib/orders';
import { recordPayPalPayouts } from '@/lib/payouts';
import {
  isPayPalEnabled,
  parsePayPalMoney,
  verifyPayPalWebhook,
  type PayPalCaptureResult
} from '@/lib/paypal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject {
  return value && typeof value === 'object' ? (value as JsonObject) : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function captureFromOrderEvent(resource: JsonObject): PayPalCaptureResult {
  const unit = asObject(asArray(resource.purchase_units)[0]);
  const payments = asObject(unit.payments);
  const capture = asObject(asArray(payments.captures)[0]);

  return {
    status: (asString(capture.status) || asString(resource.status)).toUpperCase(),
    captureId: asString(capture.id) || null,
    amount: parsePayPalMoney(capture.amount)
  };
}

export async function POST(request: Request) {
  if (!isPayPalEnabled() || !process.env.PAYPAL_WEBHOOK_ID) {
    return NextResponse.json({ error: 'webhook_not_configured' }, { status: 400 });
  }

  const rawBody = await request.text();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const root = asObject(parsed);
  const eventType = asString(root.event_type).toUpperCase();
  const eventId = asString(root.id);

  if (!eventType || !eventId) {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const verified = await verifyPayPalWebhook(parsed, request.headers);
  if (!verified) {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 400 });
  }

  const existing = await prisma.webhookEvent.findUnique({
    where: { provider_eventId: { provider: 'PAYPAL', eventId } }
  });
  if (existing) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const resource = asObject(root.resource);
  const unit = asObject(asArray(resource.purchase_units)[0]);
  const customId =
    asString(resource.custom_id) ||
    asString(resource.invoice_id) ||
    asString(unit.custom_id) ||
    asString(unit.invoice_id);
  const related = asObject(asObject(resource.supplementary_data).related_ids);
  const providerOrderId =
    asString(related.order_id) ||
    (eventType.startsWith('CHECKOUT.ORDER.') ? asString(resource.id) : '');

  let order = customId
    ? await prisma.order.findUnique({
        where: { id: customId },
        select: {
          id: true,
          status: true,
          totalCents: true,
          paymentProvider: true,
          paypalOrderId: true
        }
      })
    : null;

  if (!order && providerOrderId) {
    order = await prisma.order.findUnique({
      where: { paypalOrderId: providerOrderId },
      select: {
        id: true,
        status: true,
        totalCents: true,
        paymentProvider: true,
        paypalOrderId: true
      }
    });
  }

  if (!order || order.paymentProvider !== 'PAYPAL') {
    console.warn('PayPal webhook without matching order', eventType, eventId, providerOrderId);
    return NextResponse.json({ received: true });
  }

  if (!order.paypalOrderId && providerOrderId) {
    await prisma.order.updateMany({
      where: { id: order.id, paypalOrderId: null },
      data: { paypalOrderId: providerOrderId }
    });
  }

  if (eventType === 'PAYMENT.CAPTURE.COMPLETED' || eventType === 'CHECKOUT.ORDER.COMPLETED') {
    const result =
      eventType === 'PAYMENT.CAPTURE.COMPLETED'
        ? {
            status: (asString(resource.status) || 'COMPLETED').toUpperCase(),
            captureId: asString(resource.id) || null,
            amount: parsePayPalMoney(resource.amount)
          }
        : captureFromOrderEvent(resource);

    if (
      result.status !== 'COMPLETED' ||
      !result.amount ||
      result.amount.cents !== order.totalCents ||
      result.amount.currency !== 'EUR'
    ) {
      console.error('PayPal webhook amount mismatch', {
        orderId: order.id,
        eventType,
        status: result.status,
        expected: order.totalCents,
        received: result.amount
      });
      return NextResponse.json({ received: true });
    }

    if (result.captureId) {
      await prisma.order.updateMany({
        where: { id: order.id, paypalCaptureId: null },
        data: { paypalCaptureId: result.captureId }
      });
    }

    await markOrderPaid(order.id);
    await recordPayPalPayouts(order.id);
  }

  if (eventType === 'PAYMENT.CAPTURE.DENIED') {
    await prisma.order.updateMany({
      where: { id: order.id, status: 'PENDING' },
      data: { status: 'CANCELLED' }
    });
  }

  try {
    await prisma.webhookEvent.create({
      data: {
        provider: 'PAYPAL',
        eventId,
        eventType,
        orderId: order.id
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      return NextResponse.json({ received: true, duplicate: true });
    }
    throw error;
  }

  return NextResponse.json({ received: true });
}
