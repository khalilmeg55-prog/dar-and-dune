'use client';

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useActionState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { createProduct, updateProduct, type FormState } from '@/lib/actions/products';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { interpolate } from '@/lib/i18n/config';
import { CITIES } from '@/lib/catalog';
import { formatPrice, madEquivalent, retailPriceCents } from '@/lib/money';

type CategoryOption = { id: string; nameFr: string; nameEn: string; nameAr: string };

export type ProductFormDefaults = {
  id?: string;
  slug?: string;
  title: string;
  titleEn: string;
  titleAr: string;
  description: string;
  descriptionEn: string;
  descriptionAr: string;
  priceCents: number;
  stock: number;
  city: string;
  categoryId: string;
  images: { url: string }[];
};

export function ProductForm({
  locale,
  dict,
  mode,
  categories,
  product
}: {
  locale: string;
  dict: Dictionary;
  mode: 'create' | 'edit';
  categories: CategoryOption[];
  product?: ProductFormDefaults;
}) {
  const action = mode === 'edit' ? updateProduct : createProduct;
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const t = dict.dashboard.productForm;

  const [uploading, setUploading] = useState(false);
  const [actionPending, startActionTransition] = useTransition();
  const [clientError, setClientError] = useState<string | null>(null);
  const [price, setPrice] = useState(product ? (product.priceCents / 100).toFixed(2) : '');
  const [existingImages, setExistingImages] = useState<string[]>(product?.images.map((image) => image.url) ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const previews = useMemo(
    () => newFiles.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [newFiles]
  );
  const previewRef = useRef(previews);
  previewRef.current = previews;

  useEffect(() => {
    return () => {
      previewRef.current.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, []);

  const priceNumber = Number(price);
  const retail = Number.isFinite(priceNumber) && priceNumber > 0 ? retailPriceCents(Math.round(priceNumber * 100)) : 0;
  const busy = pending || actionPending || uploading;
  const errorMessage = clientError ?? state.error;

  // Les images sont envoyees une par une vers /api/uploads : chaque requete
  // reste ainsi sous la limite de charge utile des Netlify Functions.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    setClientError(null);

    const uploadedUrls: string[] = [];
    if (newFiles.length > 0) {
      setUploading(true);
      try {
        for (const file of newFiles) {
          const body = new FormData();
          body.append('file', file);
          const response = await fetch('/api/uploads', { method: 'POST', body });
          const data = (await response.json().catch(() => null)) as
            | { url?: string; error?: string }
            | null;
          if (!response.ok || !data?.url) {
            setClientError(data?.error === 'size' ? t.tooLarge : t.uploadError);
            return;
          }
          uploadedUrls.push(data.url);
        }
      } catch {
        setClientError(t.uploadError);
        return;
      } finally {
        setUploading(false);
      }
    }

    formData.delete('images');
    formData.set('uploadedImages', JSON.stringify(uploadedUrls));
    // useActionState doit etre declenche dans une transition, sinon React
    // signale un appel hors transition et la redirection Next casse le routeur.
    startActionTransition(() => {
      formAction(formData);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      {mode === 'edit' && product?.id ? <input type="hidden" name="productId" value={product.id} /> : null}
      <input type="hidden" name="keepImages" value={JSON.stringify(existingImages)} />

      {errorMessage ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{errorMessage}</p>
      ) : null}

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold text-ink">{t.content}</h2>
          <p className="text-[11px] text-ink-muted">{t.contentHint}</p>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label htmlFor="title" className="label">
              {t.titleFr} *
            </label>
            <input id="title" name="title" required defaultValue={product?.title ?? ''} className="input" />
          </div>
          <div>
            <label htmlFor="titleEn" className="label">
              {t.titleEn}
            </label>
            <input id="titleEn" name="titleEn" defaultValue={product?.titleEn ?? ''} className="input" />
          </div>
          <div>
            <label htmlFor="titleAr" className="label">
              {t.titleAr}
            </label>
            <input id="titleAr" name="titleAr" defaultValue={product?.titleAr ?? ''} className="input" dir="rtl" />
          </div>
          <div>
            <label htmlFor="categoryId" className="label">
              {t.category} *
            </label>
            <select
              id="categoryId"
              name="categoryId"
              required
              defaultValue={product?.categoryId ?? ''}
              className="input"
            >
              <option value="">—</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {locale === 'ar' ? category.nameAr : locale === 'en' ? category.nameEn : category.nameFr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="description" className="label">
              {t.descriptionFr} *
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              required
              defaultValue={product?.description ?? ''}
              className="input resize-y"
            />
          </div>
          <div>
            <label htmlFor="descriptionEn" className="label">
              {t.descriptionEn}
            </label>
            <textarea
              id="descriptionEn"
              name="descriptionEn"
              rows={5}
              defaultValue={product?.descriptionEn ?? ''}
              className="input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="descriptionAr" className="label">
              {t.descriptionAr}
            </label>
            <textarea
              id="descriptionAr"
              name="descriptionAr"
              rows={4}
              defaultValue={product?.descriptionAr ?? ''}
              className="input resize-y"
              dir="rtl"
            />
          </div>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">{dict.dashboard.overview}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="city" className="label">
              {t.city} *
            </label>
            <select id="city" name="city" required defaultValue={product?.city ?? ''} className="input">
              <option value="">—</option>
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="price" className="label">
              {t.priceLabel} *
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min="1"
              step="0.01"
              required
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="stock" className="label">
              {t.stock} *
            </label>
            <input
              id="stock"
              name="stock"
              type="number"
              min="0"
              step="1"
              required
              defaultValue={product?.stock ?? 1}
              className="input"
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-sand-100 px-4 py-3 text-xs leading-relaxed text-ink-soft">
          <p className="font-semibold text-ink">
            {interpolate(t.priceHint, { price: formatPrice(retail, locale) })}
          </p>
          {retail > 0 ? (
            <p className="mt-0.5">
              {interpolate(t.priceMad, { mad: `${madEquivalent(retail).toLocaleString('fr-FR')}` })}
            </p>
          ) : null}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-xl font-semibold text-ink">{t.images}</h2>
        <p className="mt-1 text-[11px] text-ink-muted">{t.imagesHint}</p>

        {existingImages.length > 0 ? (
          <div className="mt-4">
            <p className="label">{t.existingImages}</p>
            <div className="flex flex-wrap gap-3">
              {existingImages.map((url) => (
                <div
                  key={url}
                  className="group relative h-20 w-20 overflow-hidden rounded-xl border border-ink/10 bg-sand-100"
                >
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setExistingImages((current) => current.filter((item) => item !== url))}
                    className="absolute end-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-white opacity-0 transition group-hover:opacity-100"
                    aria-label={t.removeImage}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-4">
          <label
            htmlFor="images"
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-ink/20 bg-sand-50 px-6 py-8 text-center transition hover:border-clay-500/50"
          >
            <ImagePlus size={22} className="text-ink-muted" />
            <span className="mt-2 text-sm font-semibold text-ink">{t.upload}</span>
            <span className="mt-1 text-[11px] text-ink-muted">JPEG · PNG · WebP — max 5 MB</span>
            <input
              id="images"
              name="images"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="sr-only"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                setNewFiles(files.slice(0, Math.max(0, 4 - existingImages.length)));
              }}
            />
          </label>

          {previews.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-3">
              {previews.map((preview) => (
                <div key={preview.url} className="relative h-20 w-20 overflow-hidden rounded-xl border border-ink/10">
                  <img src={preview.url} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? dict.common.saving : t.save}
        </button>
        <Link href={`/${locale}/tableau-de-bord/produits`} className="btn-outline">
          {dict.common.cancel}
        </Link>
        {mode === 'edit' && product?.slug ? (
          <Link
            href={`/${locale}/produit/${product.slug}`}
            className="text-xs font-semibold text-ink-soft underline-offset-2 hover:underline"
          >
            {t.viewPublic}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
