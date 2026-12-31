import { createHmac, timingSafeEqual } from 'node:crypto';
import { authSecret } from './secrets';

export function invoiceToken(orderId: string): string {
  return createHmac('sha256', authSecret()).update(`invoice:${orderId}`).digest('hex');
}

export function verifyInvoiceToken(orderId: string, token: string | null): boolean {
  if (!token) return false;
  const expected = Buffer.from(invoiceToken(orderId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function invoicePath(orderId: string): string {
  return `/api/invoice/${orderId}?token=${invoiceToken(orderId)}`;
}
