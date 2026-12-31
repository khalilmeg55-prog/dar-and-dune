import { createHmac, timingSafeEqual } from 'node:crypto';
import { MAD_PER_EUR, madPaymentAmountCents } from './money';

const DEFAULT_BASE_URL = 'https://api-psp.charipay.ma';

export class ChariPayError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.name = 'ChariPayError';
    this.code = code;
    this.status = status;
  }
}

export function isChariPayEnabled(): boolean {
  return Boolean(process.env.CHARIPAY_API_KEY);
}

export function chariPayBaseUrl(): string {
  return (process.env.CHARIPAY_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

function apiKey(): string {
  const value = process.env.CHARIPAY_API_KEY;
  if (!value) throw new ChariPayError('NOT_CONFIGURED', 'CHARIPAY_API_KEY is missing');
  return value;
}

export type ChariPayCheckout = {
  sessionId: string;
  checkoutUrl: string;
  amountMadCents: number;
};

export type ChariPaySettlement = {
  walletId: string;
  subMerchantReference?: string;
};

type CreateCheckoutParams = {
  orderId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  locale: string;
  origin: string;
  amountCents: number;
  exchangeRate?: number;
  settlement?: ChariPaySettlement | null;
};

export async function createChariPayCheckout(params: CreateCheckoutParams): Promise<ChariPayCheckout> {
  if (!params.origin.startsWith('https://')) {
    throw new ChariPayError('HTTPS_REQUIRED', 'ChariPay requires public HTTPS return URLs');
  }

  const rate = params.exchangeRate ?? MAD_PER_EUR;
  const amountMadCents = madPaymentAmountCents(params.amountCents, rate);
  const acceptUrl = `${params.origin}/${params.locale}/commande/merci?order=${encodeURIComponent(
    params.orderId
  )}&provider=charipay`;

  const payload = {
    amount: amountMadCents / 100,
    orderId: params.orderId,
    singleUse: true,
    externalId: params.orderId,
    config: {
      customer: {
        email: params.email,
        phone: params.phone,
        firstName: params.firstName,
        lastName: params.lastName
      },
      urls: {
        accept: acceptUrl,
        decline: `${params.origin}/${params.locale}/panier`,
        notification: `${params.origin}/api/charipay/webhook`,
        externalReference: params.orderId
      },
      frontend: {
        theme: 'light',
        companyName: 'Dar & Dune'
      },
      ...(params.settlement ? { settlement: params.settlement } : {})
    },
    metadata: {
      orderId: params.orderId,
      locale: params.locale
    },
    expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    notifyOnFailure: true
  };

  const response = await fetch(`${chariPayBaseUrl()}/v1/payment-sessions`, {
    method: 'POST',
    headers: {
      'X-CHARI-PAY-API-KEY': apiKey(),
      'Content-Type': 'application/json',
      'Idempotency-Key': `checkout_${params.orderId}`
    },
    body: JSON.stringify(payload),
    cache: 'no-store'
  });

  const text = await response.text();
  let data: unknown = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }

  if (!response.ok) {
    const parsed = data as { error?: { code?: unknown; message?: unknown } } | null;
    const code = typeof parsed?.error?.code === 'string' ? parsed.error.code : `HTTP_${response.status}`;
    const message =
      typeof parsed?.error?.message === 'string' ? parsed.error.message : text.slice(0, 300) || 'ChariPay error';
    throw new ChariPayError(code, message, response.status);
  }

  const parsed = data as { sessionId?: unknown; checkoutUrl?: unknown } | null;
  const sessionId = typeof parsed?.sessionId === 'string' ? parsed.sessionId : '';
  const checkoutUrl = typeof parsed?.checkoutUrl === 'string' ? parsed.checkoutUrl : '';

  if (!sessionId || !checkoutUrl) {
    throw new ChariPayError('INVALID_RESPONSE', 'ChariPay returned no checkout URL', response.status);
  }

  return { sessionId, checkoutUrl, amountMadCents };
}

export type ChariPaySession = {
  sessionId?: string;
  status?: string;
  amount?: number;
  currency?: string;
  orderId?: string;
};

export async function retrieveChariPaySession(sessionId: string): Promise<ChariPaySession | null> {
  if (!isChariPayEnabled()) return null;

  const response = await fetch(
    `${chariPayBaseUrl()}/v1/payment-sessions/${encodeURIComponent(sessionId)}`,
    {
      headers: { 'X-CHARI-PAY-API-KEY': apiKey() },
      cache: 'no-store'
    }
  );

  if (!response.ok) {
    if (response.status !== 404) {
      console.error('ChariPay session lookup failed', sessionId, response.status, await response.text());
    }
    return null;
  }

  return (await response.json().catch(() => null)) as ChariPaySession | null;
}

export function verifyChariPayWebhook(
  rawBody: string,
  signature: string | null,
  timestamp: string | null,
  secret = process.env.CHARIPAY_WEBHOOK_SECRET
): boolean {
  if (!secret || !signature || !timestamp) return false;

  const timestampMs = Number(timestamp);
  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > 5 * 60 * 1000) {
    return false;
  }

  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;

  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest();
  const given = Buffer.from(signature, 'hex');

  return expected.length === given.length && timingSafeEqual(expected, given);
}
