'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, Store, LayoutDashboard, ShieldCheck, UserRound, LogIn, LogOut } from 'lucide-react';
import type { SessionPayload } from '@/lib/auth';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/config';
import { LocaleSwitcher } from './locale-switcher';
import { logout } from '@/lib/actions/auth';

export function MobileMenu({
  locale,
  dict,
  session
}: {
  locale: Locale;
  dict: Dictionary;
  session: SessionPayload | null;
}) {
  const [open, setOpen] = useState(false);

  const links = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/boutique`, label: dict.nav.shop },
    { href: `/${locale}/artisans`, label: dict.nav.artisans }
  ];

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-white/60 text-ink"
        aria-label={dict.nav.menu}
        aria-expanded={open}
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-full border-b border-ink/10 bg-sand-50 px-4 pb-6 pt-3 shadow-lift">
          <nav className="flex flex-col">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="border-b border-ink/5 py-3 text-sm font-medium text-ink"
              >
                {link.label}
              </Link>
            ))}
            {session?.role === 'ARTISAN' ? (
              <Link
                href={`/${locale}/tableau-de-bord`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 border-b border-ink/5 py-3 text-sm font-medium text-ink"
              >
                <LayoutDashboard size={15} /> {dict.nav.dashboard}
              </Link>
            ) : null}
            {session?.role === 'ADMIN' ? (
              <Link
                href={`/${locale}/admin`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 border-b border-ink/5 py-3 text-sm font-medium text-ink"
              >
                <ShieldCheck size={15} /> {dict.nav.admin}
              </Link>
            ) : null}
            {!session ? (
              <>
                <Link
                  href={`/${locale}/inscription?role=artisan`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 border-b border-ink/5 py-3 text-sm font-medium text-clay-600"
                >
                  <Store size={15} /> {dict.nav.becomeArtisan}
                </Link>
                <Link
                  href={`/${locale}/connexion`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 py-3 text-sm font-medium text-ink"
                >
                  <LogIn size={15} /> {dict.nav.login}
                </Link>
              </>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white p-3">
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                  <UserRound size={15} /> {session.name}
                </span>
                <form action={logout}>
                  <button type="submit" className="flex items-center gap-1 text-xs font-semibold text-clay-600">
                    <LogOut size={13} /> {dict.nav.logout}
                  </button>
                </form>
              </div>
            )}
          </nav>
          <div className="mt-4 flex justify-start">
            <LocaleSwitcher current={locale} ariaLabel={dict.nav.menu} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
