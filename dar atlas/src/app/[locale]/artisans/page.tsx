import Link from 'next/link';
import { MapPin, Store } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { interpolate } from '@/lib/i18n/config';
import { formatNumber } from '@/lib/money';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.nav.artisans, description: dict.home.artisansText };
}

const tones = [
  'from-clay-100 to-sand-200',
  'from-olive-100 to-sand-200',
  'from-gold-100 to-sand-100',
  'from-sand-200 to-clay-50',
  'from-sand-300/60 to-sand-100',
  'from-clay-50 to-olive-100'
];

export default async function ArtisansPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);

  const artisans = await prisma.user.findMany({
    where: { role: 'ARTISAN' },
    include: { _count: { select: { products: { where: { active: true } } } } },
    orderBy: { createdAt: 'asc' }
  });

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">{dict.home.artisansTitle}</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">{dict.nav.artisans}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dict.home.artisansText}</p>
      </header>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {artisans.map((artisan, index) => (
          <Link
            key={artisan.id}
            href={`/${locale}/artisans/${artisan.storeSlug}`}
            className="group card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <div
              className={`relative flex h-32 items-center justify-center bg-gradient-to-br ${
                tones[index % tones.length]
              }`}
            >
              <div className="absolute inset-0 zellige-bg opacity-60" aria-hidden="true" />
              <span className="relative font-serif text-4xl text-ink/50">
                {(artisan.storeName ?? artisan.name)
                  .split(' ')
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join('')}
              </span>
            </div>
            <div className="p-5">
              <h2 className="font-serif text-xl font-semibold text-ink group-hover:text-clay-600">
                {artisan.storeName ?? artisan.name}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                <MapPin size={12} /> {artisan.city ?? 'Maroc'}
              </p>
              {artisan.storeDescription ? (
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-soft">
                  {artisan.storeDescription}
                </p>
              ) : null}
              <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-gold-600">
                <Store size={13} />
                {interpolate(dict.common.productsCount, {
                  count: formatNumber(artisan._count.products, locale)
                })}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
