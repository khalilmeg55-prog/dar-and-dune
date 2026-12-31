import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { markOrderPaid } from '@/lib/orders';
import {
  capturePayPalOrder,
  getPayPalOrder,
  paypalCaptureFromOrder,
  type PayPalCaptureResult
} from '@/lib/paypal';
import { recordPayPalPayouts } from '@/lib/payouts';
import { isLocale } from '@/lib/i18n/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function localeFrom(value: string | null): string {
  return value && isLocale(value) ? value : 'fr';
}

function successUrl(request: Request, orderId: string, locale: string): URL {
  return new URL(`/${locale}/commande/merci?order=${encodeURIComponent(orderId)}&provider=paypal`, request.url);
}

function cartUrl(request: Request, locale: string): URL {
  return new URL(`/${locale}/panier?paiement=annule`, request.url);
}

function amountMatches(result: PayPalCaptureResult, totalCents: number): boolean {
  return Boolean(
    result.amount && result.amount.cents === totalCents && result.amount.currency === 'EUR'
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderId = url.searchParams.get('order')?.trim() ?? '';
  const paypalOrderId = url.searchParams.get('token')?.trim() ?? '';
  const fallbackLocale = localeFrom(url.searchParams.get('locale'));

  if (!orderId || !paypalOrderId) {
    return NextResponse.redirect(cartUrl(request, fallbackLocale));
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      locale: true,
      totalCents: true,
      paymentProvider: true,
      paypalOrderId: true
    }
  });

  if (!order) {
    return NextResponse.redirect(cartUrl(request, fallbackLocale));
  }

  const locale = isLocale(order.locale) ? order.locale : fallbackLocale;
  const target = successUrl(request, order.id, locale);

  if (order.paymentProvider !== 'PAYPAL' || order.paypalOrderId !== paypalOrderId) {
    return NextResponse.redirect(target);
  }

  if (order.status !== 'PENDING') {
    return NextResponse.redirect(target);
  }

  let result: PayPalCaptureResult | null = null;

  try {
    result = await capturePayPalOrder(paypalOrderId, `capture_${order.id}`);
  } catch (error) {
    console.error('PayPal capture failed', error);
    try {
      result = paypalCaptureFromOrder(await getPayPalOrder(paypalOrderId));
    } catch (lookupError) {
      console.error('PayPal order lookup failed', lookupError);
    }
  }

  if (!result || result.status !== 'COMPLETED' || !amountMatches(result, order.totalCents)) {
    if (result) {
      console.error('PayPal capture not completed or amount mismatch', {
        orderId: order.id,
        status: result.status,
        expected: order.totalCents,
        received: result.amount
      });
    }
    return NextResponse.redirect(target);
  }

  if (result.captureId) {
    await prisma.order.updateMany({
      where: { id: order.id, paypalCaptureId: null },
      data: { paypalCaptureId: result.captureId }
    });
  }

  await markOrderPaid(order.id);
  await recordPayPalPayouts(order.id);

  return NextResponse.redirect(target);
}
