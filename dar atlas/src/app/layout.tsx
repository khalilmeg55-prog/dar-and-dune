import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import { Cormorant_Garamond, Jost } from 'next/font/google';
import { defaultLocale, dirFor, isLocale } from '@/lib/i18n/config';
import './globals.css';

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap'
});

const sans = Jost({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jost',
  display: 'swap'
});

export default async function RootLayout({ children }: { children: ReactNode }) {
  const headerStore = await headers();
  const raw = headerStore.get('x-locale') ?? defaultLocale;
  const locale = isLocale(raw) ? raw : defaultLocale;

  return (
    <html lang={locale} dir={dirFor(locale)} className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
