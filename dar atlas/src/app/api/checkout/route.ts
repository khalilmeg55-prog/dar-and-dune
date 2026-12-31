import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { parseCart } from '@/lib/cart';
import { validateCart } from '@/lib/orders';
import { countries } from '@/lib/countries';
import { getStripe } from '@/lib/stripe';
import { ChariPayError, createChariPayCheckout, isChariPayEnabled } from '@/lib/charipay';
import { createPayPalOrder, PayPalError } from '@/lib/paypal';
import { demoPaymentsAllowed, selectedPaymentProvider } from '@/lib/payments';
import { toE164 } from '@/lib/phone';
import { MAD_PER_EUR } from '@/lib/money';
import { requestOrigin } from '@/lib/site';

type Body = {
  items?: unknown;
  locale?: unknown;
  customer?: {
    email?: unknown;
    fullName?: unknown;
    phone?: unknown;
    address?: unknown;
    city?: unknown;
    postalCode?: unknown;
    country?: unknown;
  };
};

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body || !Array.isArray(body.items)) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const customer = body.customer ?? {};
  const email = text(customer.email).toLowerCase();
  const fullName = text(customer.fullName);
  const address = text(customer.address);
  const city = text(customer.city);
  const postalCode = text(customer.postalCode);
  const country = text(customer.country).toUpperCase();
  const phone = toE164(text(customer.phone), country);
  const locale = text(body.locale);

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    fullName.length < 2 ||
    phone.length < 8 ||
    address.length < 4 ||
    city.length < 2 ||
    !countries.some((item) => item.code === country) ||
    (isChariPayEnabled() && !phone.startsWith('+'))
  ) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const lines = parseCart(JSON.stringify(body.items));
  const validation = await validateCart(lines);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const subtotalCents = validation.subtotalCents;
  const totalCents = subtotalCents;
  const session = await getSession();
  const safeLocale = ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr';
  const stripe = getStripe();
  const paymentProvider = selectedPaymentProvider();

  if (paymentProvider === 'DEMO' && !demoPaymentsAllowed()) {
    return NextResponse.json({ error: 'payments_unavailable' }, { status: 503 });
  }

  const order = await prisma.order.create({
    data: {
      email,
      fullName,
      phone,
      address,
      city,
      postalCode: postalCode || null,
      country,
      locale: safeLocale,
      subtotalCents,
      shippingCents: 0,
      totalCents,
      status: 'PENDING',
      paymentProvider,
      userId: session?.sub ?? null,
      items: {
        create: validation.items.map((item) => ({
          productId: item.productId,
          artisanId: item.artisanId,
          title: item.title,
          image: item.image,
          unitPriceCents: item.unitPriceCents,
          artisanNetCents: item.artisanNetCents,
          quantity: item.quantity
        }))
      }
    }
  });

  const origin = await requestOrigin();

  if (paymentProvider === 'PAYPAL') {
    try {
      const checkout = await createPayPalOrder({
        orderId: order.id,
        origin,
        locale: safeLocale,
        totalCents
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { paypalOrderId: checkout.id }
      });

      return NextResponse.json({ url: checkout.approvalUrl });
    } catch (error) {
      console.error('PayPal checkout error', error);
      await prisma.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
      const code = error instanceof PayPalError ? error.code : 'paypal';
      return NextResponse.json({ error: code }, { status: 500 });
    }
  }

  if (paymentProvider === 'CHARIPAY') {
    const parts = fullName.split(/\s+/);
    const firstName = parts.shift() ?? fullName;
    const lastName = parts.join(' ') || firstName;

    let settlement: { walletId: string; subMerchantReference?: string } | null = null;
    if (process.env.CHARIPAY_SUBMERCHANT_SETTLEMENT === 'true') {
      const artisanIds = [...new Set(validation.items.map((item) => item.artisanId))];
      if (artisanIds.length === 1) {
        const artisan = await prisma.user.findUnique({
          where: { id: artisanIds[0] },
          select: { charipayWalletId: true, charipaySubMerchantReference: true }
        });
        if (artisan?.charipayWalletId) {
          settlement = {
            walletId: artisan.charipayWalletId,
            subMerchantReference: artisan.charipaySubMerchantReference ?? undefined
          };
        }
      }
    }

    try {
      const checkout = await createChariPayCheckout({
        orderId: order.id,
        email,
        firstName,
        lastName,
        phone,
        locale: safeLocale,
        origin,
        amountCents: totalCents,
        settlement
      });

      await prisma.order.update({
        where: { id: order.id },
        data: {
          charipaySessionId: checkout.sessionId,
          paymentAmountMadCents: checkout.amountMadCents,
          exchangeRate: MAD_PER_EUR
        }
      });

      return NextResponse.json({ url: checkout.checkoutUrl });
    } catch (error) {
      console.error('ChariPay checkout error', error);
      await prisma.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
      const code = error instanceof ChariPayError ? error.code : 'charipay';
      return NextResponse.json({ error: code }, { status: 500 });
    }
  }

  if (!stripe) {
    return NextResponse.json({ url: `/${safeLocale}/commande/demo/${order.id}` });
  }

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = validation.items.map((item) => ({
    price_data: {
      currency: 'eur',
      product_data: { name: item.title },
      unit_amount: item.unitPriceCents
    },
    quantity: item.quantity
  }));

  try {
    const checkout = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: email,
      line_items: lineItems,
      metadata: { orderId: order.id },
      payment_intent_data: { transfer_group: order.id },
      success_url: `${origin}/${safeLocale}/commande/merci?order=${order.id}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/${safeLocale}/panier`,
      phone_number_collection: { enabled: true }
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: checkout.id }
    });

    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    console.error('Stripe checkout error', error);
    return NextResponse.json({ error: 'stripe' }, { status: 500 });
  }
}
