import Stripe from 'stripe';

const globalForStripe = globalThis as unknown as { stripe?: Stripe | null };

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!globalForStripe.stripe) {
    globalForStripe.stripe = new Stripe(key);
  }
  return globalForStripe.stripe;
}

export function isStripeEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
