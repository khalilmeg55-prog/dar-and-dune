import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { prisma } from '@/lib/db';
import { getStripe } from '@/lib/stripe';
import { markOrderPaid } from '@/lib/orders';
import { syncPayouts, syncArtisanPendingPayouts } from '@/lib/payouts';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get('stripe-signature');

  if (!stripe || !secret || !signature) {
    return NextResponse.json({ error: 'webhook_not_configured' }, { status: 400 });
  }

  const payload = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    console.error('Stripe webhook signature check failed', error);
    return NextResponse.json({ error: 'invalid_signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.orderId;
    if (orderId) {
      await markOrderPaid(orderId);
      await syncPayouts(orderId);
    }
  }

  if (event.type === 'account.updated') {
    const account = event.data.object as Stripe.Account;
    const user = await prisma.user.findUnique({ where: { stripeAccountId: account.id } });
    if (user) {
      const onboarded = Boolean(
        account.details_submitted && account.capabilities?.transfers === 'active'
      );
      await prisma.user.update({ where: { id: user.id }, data: { stripeOnboarded: onboarded } });
      if (onboarded) await syncArtisanPendingPayouts(user.id);
    }
  }

  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.orderId;
    if (orderId) {
      await prisma.order.updateMany({
        where: { id: orderId, status: 'PENDING' },
        data: { status: 'CANCELLED' }
      });
    }
  }

  return NextResponse.json({ received: true });
}
