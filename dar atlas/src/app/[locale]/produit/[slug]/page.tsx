import Link from 'next/link';
import { Hand, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { interpolate } from '@/lib/i18n/config';
import { localizedCategory, localizedProduct } from '@/lib/catalog';
import { formatPrice, retailPriceCents } from '@/lib/money';
import { ProductGallery } from '@/components/product-gallery';
import { AddToCart } from '@/components/add-to-cart';
import { ProductCard } from '@/components/product-card';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const dict = getDictionary(locale);
  const product = await prisma.product.findUnique({
    where: { slug },
    select: {
      title: true,
      titleEn: true,
      titleAr: true,
      description: true,
      descriptionEn: true,
      descriptionAr: true,
      active: true
    }
  });

  if (!product || !product.active) return { title: dict.product.notFound };
  const text = localizedProduct(product, locale);
  return { title: text.title, description: text.description.slice(0, 160) };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const dict = getDictionary(locale);

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { position: 'asc' } },
      artisan: { select: { name: true, storeName: true, storeSlug: true } },
      category: true
    }
  });

  if (!product || !product.active) {
    return (
      <div className="container-page flex flex-col items-center py-24 text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.product.notFound}</h1>
        <p className="mt-3 max-w-md text-sm text-ink-soft">{dict.product.notFoundText}</p>
        <Link href={`/${locale}/boutique`} className="btn-primary mt-8">
          {dict.product.backToShop}
        </Link>
      </div>
    );
  }

  const text = localizedProduct(product, locale);
  const price = retailPriceCents(product.priceCents);
  const artisanName = product.artisan.storeName ?? product.artisan.name;
  const images = product.images.map((image) => image.url);

  const related = await prisma.product.findMany({
    where: { active: true, categoryId: product.categoryId, id: { not: product.id } },
    include: {
      images: { orderBy: { position: 'asc' }, take: 1 },
      artisan: { select: { name: true, storeName: true } },
      category: true
    },
    orderBy: { createdAt: 'desc' },
    take: 4
  });

  const features = [
    { icon: ShieldCheck, title: dict.product.securePayment, text: dict.product.securePaymentText },
    { icon: Truck, title: dict.product.intlShipping, text: dict.product.intlShippingText },
    { icon: Hand, title: dict.product.handmade, text: dict.product.handmadeText }
  ];

  return (
    <div className="container-page py-8 sm:py-12">
      <nav className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
        <Link href={`/${locale}/boutique`} className="transition hover:text-clay-600">
          {dict.nav.shop}
        </Link>
        <span>/</span>
        <Link
          href={`/${locale}/boutique?category=${product.category.slug}`}
          className="transition hover:text-clay-600"
        >
          {localizedCategory(product.category, locale)}
        </Link>
        <span>/</span>
        <span className="truncate text-ink-soft">{text.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <ProductGallery images={images} alt={text.title} />

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-600">
            {localizedCategory(product.category, locale)}
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight text-ink">{text.title}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5">
              <MapPin size={13} />
              {interpolate(dict.product.shipsFromText, { city: product.city })}
            </span>
            {product.artisan.storeSlug ? (
              <Link
                href={`/${locale}/artisans/${product.artisan.storeSlug}`}
                className="font-semibold text-clay-600 hover:underline"
              >
                {dict.product.by} {artisanName}
              </Link>
            ) : (
              <span>
                {dict.product.by} {artisanName}
              </span>
            )}
          </div>

          <p className="mt-5 font-serif text-3xl font-bold text-ink">{formatPrice(price, locale)}</p>
          <p className="mt-1 text-[11px] text-ink-muted">{dict.common.vatIncluded}</p>
          {product.stock > 0 && product.stock <= 5 ? (
            <p className="mt-1 text-xs font-semibold text-gold-600">
              {interpolate(dict.product.stockLeft, { count: product.stock })}
            </p>
          ) : null}

          <div className="mt-6">
            <AddToCart
              productId={product.id}
              stock={product.stock}
              labels={{
                add: dict.product.addToCart,
                added: dict.product.added,
                outOfStock: dict.product.outOfStock,
                quantity: dict.product.quantity
              }}
            />
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-ink/10 bg-white p-4">
                <feature.icon size={18} className="text-gold-600" />
                <p className="mt-2 text-xs font-semibold text-ink">{feature.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{feature.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 border-t border-ink/10 pt-6">
            <h2 className="font-serif text-xl font-semibold text-ink">{dict.product.description}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{text.description}</p>
          </div>

          {product.artisan.storeSlug ? (
            <Link
              href={`/${locale}/artisans/${product.artisan.storeSlug}`}
              className="btn-outline mt-6 inline-flex"
            >
              {dict.product.viewStore}
            </Link>
          ) : null}
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-serif text-2xl text-ink">{dict.product.related}</h2>
          <div className="mt-6 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
