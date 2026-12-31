import { MapPin, Phone, Store } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { interpolate } from '@/lib/i18n/config';
import { ProductCard } from '@/components/product-card';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  const artisan = await prisma.user.findFirst({
    where: { storeSlug: slug, role: 'ARTISAN' },
    select: { storeName: true, name: true, storeDescription: true }
  });
  if (!artisan) return {};
  return {
    title: artisan.storeName ?? artisan.name,
    description: artisan.storeDescription ?? undefined
  };
}

export default async function ArtisanStorePage({
  params
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const dict = getDictionary(locale);

  const artisan = await prisma.user.findFirst({
    where: { storeSlug: slug, role: 'ARTISAN' },
    include: {
      products: {
        where: { active: true },
        include: {
          images: { orderBy: { position: 'asc' }, take: 1 },
          artisan: { select: { name: true, storeName: true } },
          category: true
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!artisan) {
    return (
      <div className="container-page flex flex-col items-center py-24 text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.notfound.title}</h1>
        <p className="mt-3 max-w-md text-sm text-ink-soft">{dict.notfound.text}</p>
      </div>
    );
  }

  const storeName = artisan.storeName ?? artisan.name;
  const initials = storeName
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('');

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-card">
        <div className="relative flex h-40 items-center justify-center bg-gradient-to-br from-clay-100 via-sand-100 to-olive-100">
          <div className="absolute inset-0 zellige-bg opacity-50" aria-hidden="true" />
          <span className="relative font-serif text-5xl text-ink/50">{initials}</span>
        </div>
        <div className="p-6 sm:p-8">
          <p className="eyebrow">{dict.nav.artisans}</p>
          <h1 className="mt-2 font-serif text-4xl text-ink">{storeName}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5">
              <MapPin size={13} /> {artisan.city ?? 'Maroc'}
            </span>
            {artisan.phone ? (
              <span className="flex items-center gap-1.5">
                <Phone size={13} /> {artisan.phone}
              </span>
            ) : null}
            <span className="flex items-center gap-1.5">
              <Store size={13} />
              {interpolate(dict.common.productsCount, { count: artisan.products.length })}
            </span>
          </div>
          {artisan.storeDescription ? (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">{artisan.storeDescription}</p>
          ) : null}
        </div>
      </header>

      <section className="mt-10">
        <h2 className="font-serif text-2xl text-ink">{dict.shop.title}</h2>

        {artisan.products.length === 0 ? (
          <div className="card mt-5 flex flex-col items-center px-6 py-16 text-center">
            <h3 className="font-serif text-xl text-ink">{dict.shop.noResults}</h3>
            <p className="mt-2 max-w-sm text-sm text-ink-soft">{dict.shop.noResultsText}</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {artisan.products.map((product) => (
              <ProductCard key={product.id} product={product} locale={locale} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
