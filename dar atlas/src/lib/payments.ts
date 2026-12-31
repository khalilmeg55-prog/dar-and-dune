import { isChariPayEnabled } from './charipay';
import { isPayPalEnabled } from './paypal';
import { isStripeEnabled } from './stripe';

export type PaymentProvider = 'PAYPAL' | 'CHARIPAY' | 'STRIPE' | 'DEMO';

export function selectedPaymentProvider(): PaymentProvider {
  if (isPayPalEnabled()) return 'PAYPAL';
  if (isChariPayEnabled()) return 'CHARIPAY';
  if (isStripeEnabled()) return 'STRIPE';
  return 'DEMO';
}

/**
 * Le mode demonstration (paiement simule) est reserve au developpement et aux
 * environnements de test ayant explicitement defini ALLOW_DEMO_PAYMENTS=true.
 * En production sans cle de paiement, la commande est refusee : impossible de
 * marquer une commande payee sans encaissement reel.
 */
export function demoPaymentsAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_PAYMENTS === 'true';
}
