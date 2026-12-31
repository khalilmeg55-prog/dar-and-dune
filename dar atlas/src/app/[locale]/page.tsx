import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Coffee,
  Frame,
  Gem,
  Globe2,
  HeartHandshake,
  Lamp,
  Layers,
  MapPin,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Wind
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { interpolate } from '@/lib/i18n/config';
import { localizedCategory, localizedProduct } from '@/lib/catalog';
import { formatNumber, formatPrice, retailPriceCents } from '@/lib/money';
import { countries } from '@/lib/countries';
import { ProductCard } from '@/components/product-card';

export const dynamic = 'force-dynamic';

const categoryIcons: Record<string, LucideIcon> = {
  tapis: Layers,
  poterie: Coffee,
  cuir: Briefcase,
  bijoux: Gem,
  lanternes: Lamp,
  paniers: ShoppingBasket,
  the: Coffee,
  foulards: Wind,
  miroirs: Frame
};

const artisanTones = [
  'from-clay-100 to-sand-200',
  'from-olive-100 to-sand-200',
  'from-gold-100 to-sand-100',
  'from-sand-200 to-clay-50'
];

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);

  const [categories, products, artisans, artisanCount, cityRows] = await Promise.all([
    prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { position: 'asc' }
    }),
    prisma.product.findMany({
      where: { active: true },
      include: {
        images: { orderBy: { position: 'asc' }, take: 1 },
        artisan: { select: { name: true, storeName: true } },
        category: true
      },
      orderBy: { createdAt: 'desc' },
      take: 8
    }),
    prisma.user.findMany({
      where: { role: 'ARTISAN' },
      include: { _count: { select: { products: { where: { active: true } } } } },
      orderBy: { createdAt: 'asc' },
      take: 4
    }),
    prisma.user.count({ where: { role: 'ARTISAN' } }),
    prisma.product.findMany({ distinct: ['city'], select: { city: true }, where: { active: true } })
  ]);

  const stats = [
    { value: `${formatNumber(artisanCount, locale)}+`, label: dict.home.statArtisans },
    { value: `${formatNumber(cityRows.length, locale)}`, label: dict.home.statCities },
    { value: `${formatNumber(countries.length, locale)}`, label: dict.home.statCountries },
    { value: '100%', label: dict.home.statSecure }
  ];

  const values = [
    { icon: HeartHandshake, title: dict.home.value1Title, text: dict.home.value1Text },
    { icon: Globe2, title: dict.home.value2Title, text: dict.home.value2Text },
    { icon: ShieldCheck, title: dict.home.value3Title, text: dict.home.value3Text },
    { icon: BadgeCheck, title: dict.home.value4Title, text: dict.home.value4Text }
  ];

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/10 bg-gradient-to-b from-sand-100 via-sand-50 to-sand-50">
        <div className="absolute inset-0 zellige-bg opacity-80" aria-hidden="true" />
        <div className="container-page relative grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <Sparkles size={13} /> {dict.home.eyebrow}
            </p>
            <h1 className="mt-5 font-serif text-4xl leading-[1.08] text-ink sm:text-5xl lg:text-[3.6rem]">
              {dict.home.title1}
              <span className="mt-2 block italic text-clay-600">{dict.home.title2}</span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ink-soft">{dict.home.text}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={`/${locale}/boutique`} className="btn-primary">
                {dict.home.ctaShop} <ArrowRight size={16} className="rtl:rotate-180" />
              </Link>
              <Link href={`/${locale}/artisans`} className="btn-outline">
                {dict.home.ctaArtisans}
              </Link>
            </div>

            <dl className="mt-12 grid max-w-xl grid-cols-2 gap-6 border-t border-ink/10 pt-7 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="font-serif text-2xl font-semibold text-ink">{stat.value}</dt>
                  <dd className="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-[430px]">
            <div className="arch-frame overflow-hidden border border-ink/10 bg-white p-2.5 shadow-lift">
              <img
                src="/images/products/tapis-berbere.svg"
                alt={dict.home.featuredTitle}
                className="arch-frame h-[430px] w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-8 -start-4 w-40 -rotate-6 overflow-hidden rounded-2xl border-4 border-sand-50 shadow-lift sm:-start-8 sm:w-44">
              <img src="/images/products/lanterne-marrakech.svg" alt="" className="w-full" />
            </div>
            <div className="absolute -top-5 end-2 w-24 rotate-6 overflow-hidden rounded-2xl border-4 border-sand-50 shadow-lift sm:-end-4 sm:w-28">
              <img src="/images/products/tagine-artisanal.svg" alt="" className="w-full" />
            </div>
            <div className="absolute -bottom-3 end-4 flex h-24 w-24 items-center justify-center rounded-full border border-gold-500/40 bg-gold-400 text-center font-serif text-[11px] font-semibold uppercase leading-tight tracking-[0.08em] text-ink shadow-lift sm:end-8">
              {dict.product.handmade}
              <span className="mt-0.5 text-[9px] font-sans normal-case tracking-normal text-ink-soft">
                Maroc
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{dict.home.categoriesTitle}</p>
            <h2 className="mt-2 font-serif text-3xl text-ink">{dict.home.categoriesText}</h2>
          </div>
          <Link href={`/${locale}/boutique`} className="text-sm font-semibold text-clay-600 hover:text-clay-700">
            {dict.common.viewAll} →
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => {
            const Icon = categoryIcons[category.slug] ?? Sparkles;
            return (
              <Link
                key={category.id}
                href={`/${locale}/boutique?category=${category.slug}`}
                className="group card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-clay-50 text-clay-600 transition group-hover:bg-clay-500 group-hover:text-white">
                  <Icon size={20} strokeWidth={1.7} />
                </span>
                <span>
                  <span className="block font-serif text-[15px] font-semibold text-ink">
                    {localizedCategory(category, locale)}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-ink-muted">
                    {interpolate(dict.common.productsCount, {
                      count: formatNumber(category._count.products, locale)
                    })}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="border-y border-ink/10 bg-white/60">
        <div className="container-page py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">{dict.home.featuredTitle}</p>
              <h2 className="mt-2 font-serif text-3xl text-ink">{dict.home.featuredText}</h2>
            </div>
            <Link href={`/${locale}/boutique`} className="btn-outline btn-sm">
              {dict.home.ctaShop}
            </Link>
          </div>

          <div className="mt-9 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} locale={locale} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="rounded-3xl border border-ink/10 bg-sand-100 p-8 sm:p-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">{dict.home.howTitle}</p>
              <h2 className="mt-2 font-serif text-3xl text-ink">{dict.home.howText}</h2>
            </div>
            <p className="max-w-sm text-sm text-ink-soft">{dict.product.intlShippingText}</p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { n: '01', title: dict.home.how1Title, text: dict.home.how1Text },
              { n: '02', title: dict.home.how2Title, text: dict.home.how2Text },
              { n: '03', title: dict.home.how3Title, text: dict.home.how3Text }
            ].map((step) => (
              <div key={step.n} className="relative border-t-2 border-ink/10 pt-5">
                <span className="absolute -top-[2px] start-0 h-[2px] w-12 bg-clay-500" />
                <span className="font-serif text-sm font-semibold tracking-[0.2em] text-gold-600">
                  {step.n}
                </span>
                <h3 className="mt-2 font-serif text-xl font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-white/60">
        <div className="container-page py-16">
          <p className="eyebrow text-center">{dict.home.valuesTitle}</p>
          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <div key={value.title} className="card p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-olive-100 text-olive-600">
                  <value.icon size={20} strokeWidth={1.7} />
                </span>
                <h3 className="mt-4 font-serif text-lg font-semibold text-ink">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="relative grid overflow-hidden rounded-3xl bg-clay-500 text-white lg:grid-cols-[1.15fr_0.85fr]">
          <div className="absolute inset-0 zellige-light" aria-hidden="true" />
          <div className="relative p-8 sm:p-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold-100">
              {dict.home.ctaTitle}
            </p>
            <h2 className="mt-3 max-w-lg font-serif text-3xl leading-tight sm:text-4xl">
              {dict.nav.becomeArtisan} <span className="italic text-gold-100">Dar &amp; Dune</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/85">{dict.home.ctaText}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={`/${locale}/inscription?role=artisan`}
                className="btn bg-white text-clay-600 hover:bg-sand-100"
              >
                {dict.home.ctaButton} <ArrowRight size={16} className="rtl:rotate-180" />
              </Link>
              <Link
                href={`/${locale}/artisans`}
                className="btn border border-white/30 text-white hover:bg-white/10"
              >
                {dict.nav.artisans}
              </Link>
            </div>
            <p className="mt-6 text-xs text-white/70">
              {dict.dashboard.commissionNote
                .replace('{share}', '67')
                .split('(')[0]
                .trim()}
            </p>
          </div>
          <div className="relative hidden items-end justify-center p-6 lg:flex">
            <div className="w-64 overflow-hidden rounded-2xl border-4 border-white/20 bg-sand-50 shadow-lift">
              <img src="/images/products/vase-ceramique.svg" alt="" className="w-full" />
            </div>
            <div className="absolute bottom-8 end-8 w-32 rotate-6 overflow-hidden rounded-xl border-4 border-white/20 shadow-lift">
              <img src="/images/products/sac-cuir.svg" alt="" className="w-full" />
            </div>
          </div>
        </div>
      </section>

      <section className="container-page pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{dict.home.artisansTitle}</p>
            <h2 className="mt-2 font-serif text-3xl text-ink">{dict.home.artisansText}</h2>
          </div>
          <Link href={`/${locale}/artisans`} className="btn-outline btn-sm">
            {dict.home.artisansButton}
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {artisans.map((artisan, index) => (
            <Link
              key={artisan.id}
              href={`/${locale}/artisans/${artisan.storeSlug}`}
              className="group card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div
                className={`flex h-24 items-center justify-center bg-gradient-to-br ${
                  artisanTones[index % artisanTones.length]
                }`}
              >
                <span className="font-serif text-3xl text-ink/60">
                  {(artisan.storeName ?? artisan.name)
                    .split(' ')
                    .slice(0, 2)
                    .map((word) => word[0])
                    .join('')}
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-serif text-lg font-semibold text-ink group-hover:text-clay-600">
                  {artisan.storeName ?? artisan.name}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                  <MapPin size={12} /> {artisan.city ?? 'Maroc'}
                </p>
                <p className="mt-3 text-xs font-medium text-ink-soft">
                  {interpolate(dict.common.productsCount, {
                    count: formatNumber(artisan._count.products, locale)
                  })}{' '}
                  · {artisan.name}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-t border-ink/10 bg-sand-100">
        <div className="container-page flex flex-wrap items-center justify-between gap-6 py-10">
          <p className="font-serif text-xl text-ink">{dict.footer.headline}</p>
          <div className="flex flex-wrap gap-3">
            {products.slice(0, 3).map((product) => {
              const text = localizedProduct(product, locale);
              return (
                <Link
                  key={product.id}
                  href={`/${locale}/produit/${product.slug}`}
                  className="flex items-center gap-3 rounded-full border border-ink/10 bg-white py-1.5 pe-4 ps-1.5 text-xs font-medium text-ink-soft transition hover:border-ink/30"
                >
                  <img
                    src={product.images[0]?.url ?? ''}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover"
                  />
                  {text.title}
                  <span className="font-bold text-ink">{formatPrice(retailPriceCents(product.priceCents), locale)}</span>
                  <span className="text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {dict.common.vatIncludedShort}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
