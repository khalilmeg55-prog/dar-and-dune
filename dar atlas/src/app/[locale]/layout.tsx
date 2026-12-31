import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/lib/i18n';
import { isLocale } from '@/lib/i18n/config';
import { getSession } from '@/lib/auth';
import { CartProvider } from '@/components/cart-provider';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export const viewport: Viewport = {
  themeColor: '#FAF4EA'
};

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return {
    title: { default: dict.meta.title, template: '%s · Dar & Dune' },
    description: dict.meta.description,
    icons: { icon: '/favicon.svg' },
    openGraph: {
      title: dict.meta.title,
      description: dict.meta.description,
      type: 'website'
    }
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const session = await getSession();

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader locale={locale} dict={dict} session={session} />
        <main className="flex-1">{children}</main>
        <SiteFooter locale={locale} dict={dict} />
      </div>
    </CartProvider>
  );
}
