'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { locales, localeShort, type Locale } from '@/lib/i18n/config';

export function LocaleSwitcher({
  current,
  ariaLabel,
  inverted = false
}: {
  current: Locale;
  ariaLabel: string;
  inverted?: boolean;
}) {
  const pathname = usePathname() || '';
  const segments = pathname.split('/').filter(Boolean);
  const rest = segments.slice(1).join('/');

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex items-center rounded-full border p-0.5 text-[11px] font-bold ${
        inverted ? 'border-sand-50/25 text-sand-100' : 'border-ink/15 text-ink-soft'
      }`}
    >
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <Link
            key={locale}
            href={`/${locale}${rest ? `/${rest}` : ''}`}
            className={`rounded-full px-2.5 py-1 transition ${
              active
                ? inverted
                  ? 'bg-sand-50 text-ink'
                  : 'bg-ink text-sand-50'
                : inverted
                  ? 'hover:bg-sand-50/10'
                  : 'hover:bg-ink/5'
            }`}
            hrefLang={locale}
          >
            {localeShort[locale]}
          </Link>
        );
      })}
    </nav>
  );
}
