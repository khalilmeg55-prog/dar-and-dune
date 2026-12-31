import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { Search, SlidersHorizontal } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { interpolate } from '@/lib/i18n/config';
import { localizedCategory } from '@/lib/catalog';
import { ProductCard } from '@/components/product-card';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.shop.title, description: dict.shop.subtitle };
}

type ShopSearch = {
  q?: string;
  category?: string;
  city?: string;
  min?: string;
  max?: string;
  sort?: string;
};

export default async function ShopPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<ShopSearch>;
}) {
  const { locale } = await params;
  const filters = await searchParams;
  const dict = getDictionary(locale);

  const q = (filters.q ?? '').trim();
  const category = filters.category ?? '';
  const city = filters.city ?? '';
  const sort = filters.sort ?? 'new';
  const min = Number(filters.min);
  const max = Number(filters.max);

  const where: Prisma.ProductWhereInput = { active: true };
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { titleEn: { contains: q } },
      { titleAr: { contains: q } },
      { description: { contains: q } }
    ];
  }
  if (category) where.category = { slug: category };
  if (city) where.city = city;

  const netMin = Number.isFinite(min) && min > 0 ? Math.round((min * 100) / 1.5) : undefined;
  const netMax = Number.isFinite(max) && max > 0 ? Math.round((max * 100) / 1.5) : undefined;
  if (netMin || netMax) {
    where.priceCents = {
      ...(netMin ? { gte: netMin } : {}),
      ...(netMax ? { lte: netMax } : {})
    };
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === 'price-asc'
      ? { priceCents: 'asc' }
      : sort === 'price-desc'
        ? { priceCents: 'desc' }
        : { createdAt: 'desc' };

  const [products, categories, cityRows] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        images: { orderBy: { position: 'asc' }, take: 1 },
        artisan: { select: { name: true, storeName: true } },
        category: true
      },
      orderBy,
      take: 60
    }),
    prisma.category.findMany({ orderBy: { position: 'asc' } }),
    prisma.product.findMany({ distinct: ['city'], select: { city: true }, where: { active: true } })
  ]);

  const resultsLabel =
    products.length === 1
      ? interpolate(dict.shop.resultsOne, { count: products.length })
      : interpolate(dict.shop.resultsMany, { count: products.length });

  const filterForm = (
    <form method="get" className="space-y-4">
      <div>
        <label className="label" htmlFor="q">
          {dict.common.search}
        </label>
        <div className="relative">
          <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder={dict.shop.searchPlaceholder}
            className="input ps-9"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="category">
          {dict.shop.category}
        </label>
        <select id="category" name="category" defaultValue={category} className="input">
          <option value="">{dict.shop.allCategories}</option>
          {categories.map((item) => (
            <option key={item.id} value={item.slug}>
              {localizedCategory(item, locale)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="city">
          {dict.shop.city}
        </label>
        <select id="city" name="city" defaultValue={city} className="input">
          <option value="">{dict.shop.allCities}</option>
          {cityRows.map((row) => (
            <option key={row.city} value={row.city}>
              {row.city}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="label">{dict.shop.priceRange}</span>
        <div className="flex items-center gap-2">
          <input
            name="min"
            type="number"
            min="0"
            step="1"
            defaultValue={filters.min ?? ''}
            placeholder={dict.shop.minPrice}
            className="input"
          />
          <span className="text-ink-muted">—</span>
          <input
            name="max"
            type="number"
            min="0"
            step="1"
            defaultValue={filters.max ?? ''}
            placeholder={dict.shop.maxPrice}
            className="input"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="sort">
          {dict.shop.sort}
        </label>
        <select id="sort" name="sort" defaultValue={sort} className="input">
          <option value="new">{dict.shop.sortNew}</option>
          <option value="price-asc">{dict.shop.sortPriceAsc}</option>
          <option value="price-desc">{dict.shop.sortPriceDesc}</option>
        </select>
      </div>

      <div className="flex gap-2 pt-1">
        <button type="submit" className="btn-primary btn-sm flex-1">
          {dict.common.apply}
        </button>
        <Link href={`/${locale}/boutique`} className="btn-outline btn-sm">
          {dict.common.clear}
        </Link>
      </div>
    </form>
  );

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Dar &amp; Dune</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">{dict.shop.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{dict.shop.subtitle}</p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[270px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-5">
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-ink-muted">
              <SlidersHorizontal size={14} /> {dict.shop.filters}
            </p>
            {filterForm}
          </div>
        </aside>

        <div>
          <details className="card mb-6 p-4 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-ink">
              <SlidersHorizontal size={15} /> {dict.shop.filters}
            </summary>
            <div className="mt-4">{filterForm}</div>
          </details>

          <div className="flex items-center justify-between gap-4 border-b border-ink/10 pb-4">
            <p className="text-sm text-ink-soft">{resultsLabel}</p>
            <p className="hidden text-xs uppercase tracking-[0.14em] text-ink-muted sm:block">
              {dict.product.uniqueNote}
            </p>
          </div>

          {products.length === 0 ? (
            <div className="card mt-8 flex flex-col items-center px-6 py-16 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sand-100 text-ink-muted">
                <Search size={22} />
              </span>
              <h2 className="mt-5 font-serif text-xl text-ink">{dict.shop.noResults}</h2>
              <p className="mt-2 max-w-sm text-sm text-ink-soft">{dict.shop.noResultsText}</p>
              <Link href={`/${locale}/boutique`} className="btn-primary btn-sm mt-6">
                {dict.common.clear}
              </Link>
            </div>
          ) : (
            <div className="mt-7 grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} locale={locale} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
