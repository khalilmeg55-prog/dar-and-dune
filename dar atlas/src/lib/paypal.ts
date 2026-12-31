const SANDBOX_BASE_URL = 'https://api-m.sandbox.paypal.com';
const LIVE_BASE_URL = 'https://api-m.paypal.com';
const CURRENCY = 'EUR';

export class PayPalError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.name = 'PayPalError';
    this.code = code;
    this.status = status;
  }
}

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject {
  return value && typeof value === 'object' ? (value as JsonObject) : {};
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function isPayPalEnabled(): boolean {
  return Boolean(
    process.env.PAYPAL_CLIENT_ID?.trim() && process.env.PAYPAL_CLIENT_SECRET?.trim()
  );
}

export function paypalBaseUrl(): string {
  return process.env.PAYPAL_MODE?.trim().toLowerCase() === 'live'
    ? LIVE_BASE_URL
    : SANDBOX_BASE_URL;
}

export function paypalAmount(cents: number): string {
  return (cents / 100).toFixed(2);
}

export type PayPalMoney = { cents: number; currency: string };

export function parsePayPalMoney(value: unknown): PayPalMoney | null {
  const amount = asObject(value);
  const currency = typeof amount.currency_code === 'string' ? amount.currency_code.toUpperCase() : '';
  const numeric = Number(amount.value);
  if (!currency || !Number.isFinite(numeric)) return null;
  return { cents: Math.round(numeric * 100), currency };
}

type PayPalLink = { rel?: string; href?: string };
type PayPalCapture = {
  id?: string;
  status?: string;
  amount?: unknown;
};
type PayPalPurchaseUnit = {
  payments?: {
    captures?: PayPalCapture[];
  };
};

export type PayPalOrderData = {
  id?: string;
  status?: string;
  links?: PayPalLink[];
  purchase_units?: PayPalPurchaseUnit[];
};

export type PayPalCaptureResult = {
  status: string;
  captureId: string | null;
  amount: PayPalMoney | null;
};

export function paypalCaptureFromOrder(data: PayPalOrderData): PayPalCaptureResult {
  const capture = data.purchase_units?.[0]?.payments?.captures?.[0];
  return {
    status: (capture?.status ?? data.status ?? '').toUpperCase(),
    captureId: typeof capture?.id === 'string' ? capture.id : null,
    amount: parsePayPalMoney(capture?.amount)
  };
}

function responseError(data: unknown, status: number, fallback: string): PayPalError {
  const parsed = asObject(data);
  const details = Array.isArray(parsed.details) ? parsed.details : [];
  const firstDetail = asObject(details[0]);
  const code =
    (typeof parsed.name === 'string' && parsed.name) ||
    (typeof firstDetail.issue === 'string' && firstDetail.issue) ||
    `HTTP_${status}`;
  const message =
    (typeof parsed.message === 'string' && parsed.message) ||
    (typeof parsed.error_description === 'string' && parsed.error_description) ||
    (typeof firstDetail.description === 'string' && firstDetail.description) ||
    fallback;
  return new PayPalError(code, message.slice(0, 300), status);
}

type TokenCache = { token: string; expiresAt: number; key: string };

const globalForPayPal = globalThis as unknown as { paypalToken?: TokenCache };

async function accessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new PayPalError('NOT_CONFIGURED', 'PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET is missing');
  }

  const key = `${paypalBaseUrl()}|${clientId}`;
  const cached = globalForPayPal.paypalToken;
  if (cached && cached.key === key && cached.expiresAt > Date.now() + 60_000) {
    return cached.token;
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch(`${paypalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json'
    },
    body: 'grant_type=client_credentials',
    cache: 'no-store'
  });

  const text = await response.text();
  const data = asObject(parseJson(text));
  if (!response.ok) {
    throw responseError(data, response.status, text.slice(0, 300) || 'PayPal authentication failed');
  }

  const token = typeof data.access_token === 'string' ? data.access_token : '';
  if (!token) {
    throw new PayPalError('INVALID_TOKEN_RESPONSE', 'PayPal returned no access token', response.status);
  }

  const expiresIn = Number(data.expires_in);
  globalForPayPal.paypalToken = {
    token,
    key,
    expiresAt: Date.now() + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 300) * 1000
  };

  return token;
}

async function paypalApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${paypalBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: 'no-store'
  });

  const text = await response.text();
  const data = text ? parseJson(text) : null;
  if (!response.ok) {
    throw responseError(data, response.status, text.slice(0, 300) || 'PayPal request failed');
  }

  return data as T;
}

export type CreatePayPalOrderParams = {
  orderId: string;
  origin: string;
  locale: string;
  totalCents: number;
};

export type PayPalCheckout = {
  id: string;
  approvalUrl: string;
};

export async function createPayPalOrder(params: CreatePayPalOrderParams): Promise<PayPalCheckout> {
  if (params.totalCents <= 0) {
    throw new PayPalError('INVALID_AMOUNT', 'PayPal amount must be greater than zero');
  }
  if (process.env.PAYPAL_MODE?.trim().toLowerCase() === 'live' && !params.origin.startsWith('https://')) {
    throw new PayPalError('HTTPS_REQUIRED', 'PayPal live requires public HTTPS return URLs');
  }

  const origin = params.origin.replace(/\/+$/, '');
  const data = await paypalApi<PayPalOrderData>('/v2/checkout/orders', {
    method: 'POST',
    headers: { 'PayPal-Request-Id': `checkout_${params.orderId}` },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: params.orderId,
          custom_id: params.orderId,
          invoice_id: params.orderId,
          description: 'Dar & Dune order',
          amount: {
            currency_code: CURRENCY,
            value: paypalAmount(params.totalCents)
          }
        }
      ],
      application_context: {
        brand_name: 'Dar & Dune',
        user_action: 'PAY_NOW',
        shipping_preference: 'NO_SHIPPING',
        return_url: `${origin}/api/paypal/return?order=${encodeURIComponent(
          params.orderId
        )}&locale=${encodeURIComponent(params.locale)}`,
        cancel_url: `${origin}/${encodeURIComponent(params.locale)}/panier?paiement=annule`
      }
    })
  });

  const id = typeof data.id === 'string' ? data.id : '';
  const approvalUrl =
    data.links?.find((link) => link.rel === 'approve' || link.rel === 'payer-action')?.href ?? '';

  if (!id || !approvalUrl) {
    throw new PayPalError('INVALID_RESPONSE', 'PayPal returned no checkout URL');
  }

  return { id, approvalUrl };
}

export async function capturePayPalOrder(
  paypalOrderId: string,
  idempotencyKey: string
): Promise<PayPalCaptureResult> {
  const data = await paypalApi<PayPalOrderData>(
    `/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: 'POST',
      headers: { 'PayPal-Request-Id': idempotencyKey },
      body: '{}'
    }
  );

  return paypalCaptureFromOrder(data);
}

export async function getPayPalOrder(paypalOrderId: string): Promise<PayPalOrderData> {
  return paypalApi<PayPalOrderData>(`/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`, {
    method: 'GET'
  });
}

export async function verifyPayPalWebhook(event: unknown, headers: Headers): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID?.trim();
  if (!webhookId || !isPayPalEnabled()) return false;

  const authAlgo = headers.get('paypal-auth-algo');
  const certUrl = headers.get('paypal-cert-url');
  const transmissionId = headers.get('paypal-transmission-id');
  const transmissionSig = headers.get('paypal-transmission-sig');
  const transmissionTime = headers.get('paypal-transmission-time');

  if (!authAlgo || !certUrl || !transmissionId || !transmissionSig || !transmissionTime) {
    return false;
  }

  try {
    const result = await paypalApi<{ verification_status?: string }>(
      '/v1/notifications/verify-webhook-signature',
      {
        method: 'POST',
        body: JSON.stringify({
          auth_algo: authAlgo,
          cert_url: certUrl,
          transmission_id: transmissionId,
          transmission_sig: transmissionSig,
          transmission_time: transmissionTime,
          webhook_id: webhookId,
          webhook_event: event
        })
      }
    );
    return result.verification_status === 'SUCCESS';
  } catch (error) {
    console.error('PayPal webhook verification failed', error);
    return false;
  }
}
