import type { Locale } from './i18n/config';

export const CURRENCY = 'EUR';
export const COMMISSION_RATE = 1.5;
export const COMMISSION_SHARE = 1 / COMMISSION_RATE;
export const VAT_RATE = 0.2;
export const MAD_PER_EUR = 10.8;

export function retailPriceCents(artisanNetCents: number): number {
  return Math.round(artisanNetCents * COMMISSION_RATE);
}

export function vatBreakdown(grossCents: number): { netCents: number; vatCents: number } {
  const netCents = Math.round(grossCents / (1 + VAT_RATE));
  return { netCents, vatCents: grossCents - netCents };
}

const intlLocales: Record<Locale, string> = {
  fr: 'fr-FR',
  en: 'en-GB',
  ar: 'ar-MA-u-nu-latn'
};

export function formatPrice(cents: number, locale: string): string {
  const l = (locale as Locale) in intlLocales ? (locale as Locale) : 'fr';
  return new Intl.NumberFormat(intlLocales[l], {
    style: 'currency',
    currency: CURRENCY,
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2
  }).format(cents / 100);
}

export function formatNumber(value: number, locale: string): string {
  const l = (locale as Locale) in intlLocales ? (locale as Locale) : 'fr';
  return new Intl.NumberFormat(intlLocales[l]).format(value);
}

export function formatDate(date: Date, locale: string): string {
  const l = (locale as Locale) in intlLocales ? (locale as Locale) : 'fr';
  return new Intl.DateTimeFormat(intlLocales[l], {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

export function madEquivalent(cents: number): number {
  return Math.round((cents / 100) * MAD_PER_EUR);
}

export function madPaymentAmountCents(eurCents: number, rate = MAD_PER_EUR): number {
  return Math.round((eurCents / 100) * rate * 100);
}

export function formatMadCents(madCents: number, locale: string): string {
  const l = (locale as Locale) in intlLocales ? (locale as Locale) : 'fr';
  return new Intl.NumberFormat(intlLocales[l], {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: madCents % 100 === 0 ? 0 : 2
  }).format(madCents / 100);
}
