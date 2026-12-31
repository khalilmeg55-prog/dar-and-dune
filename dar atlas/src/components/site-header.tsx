import Link from 'next/link';
import { ChevronDown, LayoutDashboard, LogOut, ShieldCheck, Store, UserRound } from 'lucide-react';
import type { SessionPayload } from '@/lib/auth';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/config';
import { logout } from '@/lib/actions/auth';
import { Logo } from './logo';
import { CartLink } from './cart-link';
import { LocaleSwitcher } from './locale-switcher';
import { MobileMenu } from './mobile-menu';

export function SiteHeader({
  locale,
  dict,
  session
}: {
  locale: Locale;
  dict: Dictionary;
  session: SessionPayload | null;
}) {
  const links = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/boutique`, label: dict.nav.shop },
    { href: `/${locale}/artisans`, label: dict.nav.artisans }
  ];

  return (
    <>
      <div className="bg-ink text-sand-100">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[10.5px] uppercase tracking-[0.16em]">
          <p className="truncate">{dict.footer.madeIn}</p>
          <p className="hidden items-center gap-2 sm:flex">
            <span className="h-1 w-1 rounded-full bg-gold-400" />
            {dict.home.statSecure}
          </p>
        </div>
      </div>

      <div className="sticky top-0 z-40 border-b border-ink/10 bg-sand-50/95 backdrop-blur">
        <div className="container-page flex h-[76px] items-center justify-between gap-4">
          <Logo locale={locale} />

          <nav className="hidden items-center gap-8 text-[13px] font-semibold text-ink-soft lg:flex">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="transition hover:text-clay-600">
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">
              <LocaleSwitcher current={locale} ariaLabel={dict.nav.menu} />
            </div>
            <CartLink locale={locale} label={dict.nav.cart} />

            {session ? (
              <details className="group relative hidden sm:block">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-ink/15 bg-white/60 px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-ink/35">
                  <UserRound size={15} strokeWidth={1.8} />
                  <span className="max-w-[110px] truncate">{session.name.split(' ')[0]}</span>
                  <ChevronDown size={13} className="transition group-open:rotate-180" />
                </summary>
                <div className="absolute end-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-ink/10 bg-white p-2 shadow-lift">
                  <p className="truncate px-3 pb-2 pt-1 text-[11px] text-ink-muted">{session.email}</p>
                  {session.role === 'ARTISAN' ? (
                    <>
                      <Link
                        href={`/${locale}/tableau-de-bord`}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand-100"
                      >
                        <LayoutDashboard size={15} /> {dict.nav.dashboard}
                      </Link>
                      <Link
                        href={`/${locale}/tableau-de-bord/boutique`}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand-100"
                      >
                        <Store size={15} /> {dict.dashboard.store}
                      </Link>
                    </>
                  ) : null}
                  {session.role === 'ADMIN' ? (
                    <Link
                      href={`/${locale}/admin`}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-sand-100"
                    >
                      <ShieldCheck size={15} /> {dict.nav.admin}
                    </Link>
                  ) : null}
                  <form action={logout} className="border-t border-ink/5 pt-1">
                    <button
                      type="submit"
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-clay-600 transition hover:bg-clay-50"
                    >
                      <LogOut size={15} /> {dict.nav.logout}
                    </button>
                  </form>
                </div>
              </details>
            ) : (
              <Link href={`/${locale}/connexion`} className="btn-outline btn-sm hidden sm:inline-flex">
                {dict.nav.login}
              </Link>
            )}

            <MobileMenu locale={locale} dict={dict} session={session} />
          </div>
        </div>
      </div>
    </>
  );
}
