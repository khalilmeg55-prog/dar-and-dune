import Link from 'next/link';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/config';
import { Logo } from './logo';

export function SiteFooter({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-ink text-sand-100">
      <div className="absolute inset-0 zellige-light opacity-70" aria-hidden="true" />
      <div className="container-page relative">
        <div className="grid gap-10 border-b border-sand-50/10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo locale={locale} inverted />
            <p className="mt-5 text-sm leading-relaxed text-sand-200/80">{dict.footer.about}</p>
            <p className="mt-6 font-serif text-2xl text-sand-100">{dict.footer.headline}</p>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.24em] text-gold-400">
              {dict.footer.shopTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-sand-200/85">
              <li>
                <Link href={`/${locale}/boutique`} className="transition hover:text-white">
                  {dict.nav.shop}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/artisans`} className="transition hover:text-white">
                  {dict.nav.artisans}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/inscription?role=artisan`} className="transition hover:text-white">
                  {dict.nav.becomeArtisan}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.24em] text-gold-400">
              {dict.footer.helpTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-sand-200/85">
              <li>
                <a href="mailto:contact@dardune.com" className="transition hover:text-white">
                  {dict.footer.contact}
                </a>
              </li>
              <li>
                <Link href={`/${locale}/connexion`} className="transition hover:text-white">
                  {dict.nav.account}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/commande/suivi`} className="transition hover:text-white">
                  {dict.nav.tracking}
                </Link>
              </li>
              <li>{dict.footer.shippingTitle}</li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.24em] text-gold-400">
              {dict.home.statSecure}
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-sand-200/85">{dict.product.securePaymentText}</p>
            <p className="mt-4 text-sm leading-relaxed text-sand-200/85">{dict.product.intlShippingText}</p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 py-6 text-[11px] text-sand-200/60 sm:flex-row">
          <p>
            © {year} Dar &amp; Dune. {dict.footer.rights}
          </p>
          <p className="uppercase tracking-[0.2em]">{dict.footer.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
