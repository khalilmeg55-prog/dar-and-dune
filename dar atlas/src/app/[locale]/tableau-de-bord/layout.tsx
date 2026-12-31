import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { interpolate } from '@/lib/i18n/config';
import { DashboardNav } from '@/components/dashboard-nav';
import { logout } from '@/lib/actions/auth';

export default async function DashboardLayout({
  children,
  params
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const user = await requireUser(locale, ['ARTISAN']);

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <p className="eyebrow">{dict.dashboard.title}</p>
          <h1 className="mt-2 font-serif text-3xl text-ink">
            {interpolate(dict.dashboard.welcome, { name: user.name.split(' ')[0] })}
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            {user.storeName ?? user.name} · {user.city ?? 'Maroc'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user.storeSlug ? (
            <Link href={`/${locale}/artisans/${user.storeSlug}`} className="btn-outline btn-sm">
              <ExternalLink size={13} /> {dict.dashboard.storeForm.publicPage}
            </Link>
          ) : null}
          <form action={logout}>
            <button type="submit" className="btn-outline btn-sm">
              {dict.nav.logout}
            </button>
          </form>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[230px_1fr]">
        <aside>
          <div className="lg:sticky lg:top-24">
            <DashboardNav locale={locale} dict={dict} />
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
