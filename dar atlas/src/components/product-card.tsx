import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { localizedCategory, localizedProduct } from '@/lib/catalog';
import { getDictionary } from '@/lib/i18n';
import { formatPrice, retailPriceCents } from '@/lib/money';

export type ProductCardData = {
  id: string;
  slug: string;
  title: string;
  titleEn: string | null;
  titleAr: string | null;
  description: string;
  descriptionEn: string | null;
  descriptionAr: string | null;
  priceCents: number;
  city: string;
  images: { url: string }[];
  artisan: { name: string; storeName: string | null };
  category: { nameFr: string; nameEn: string; nameAr: string };
};

export function ProductCard({ product, locale }: { product: ProductCardData; locale: string }) {
  const dict = getDictionary(locale);
  const text = localizedProduct(product, locale);
  const price = retailPriceCents(product.priceCents);
  const image = product.images[0]?.url;

  return (
    <Link href={`/${locale}/produit/${product.slug}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-ink/10 bg-sand-100">
        {image ? (
          <img
            src={image}
            alt={text.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-muted">{text.title}</div>
        )}
        <span className="absolute start-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur">
          {localizedCategory(product.category, locale)}
        </span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-serif text-[17px] font-semibold text-ink group-hover:text-clay-600">
            {text.title}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-ink-muted">
            <MapPin size={12} />
            {product.artisan.storeName ?? product.artisan.name} · {product.city}
          </p>
        </div>
        <div className="shrink-0 text-end">
          <p className="text-sm font-bold text-ink">{formatPrice(price, locale)}</p>
          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            {dict.common.vatIncludedShort}
          </p>
        </div>
      </div>
    </Link>
  );
}
