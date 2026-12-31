'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { isStoredImageUrl, saveUpload } from '@/lib/uploads';
import { uniqueSlug } from '@/lib/slug';
import { dicts } from '@/lib/i18n/dictionaries';
import { isLocale, type Locale } from '@/lib/i18n/config';

export type FormState = { error?: string; ok?: boolean };

type ProductFormDict = (typeof dicts)['fr']['dashboard']['productForm'];

function dashboardDict(locale: string) {
  return dicts[(isLocale(locale) ? locale : 'fr') as Locale].dashboard;
}

function parseUrlList(formData: FormData, field: string): string[] {
  const raw = String(formData.get(field) ?? '[]');
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((url): url is string => typeof url === 'string' && isStoredImageUrl(url));
  } catch {
    return [];
  }
}

async function collectUploads(
  formData: FormData,
  t: ProductFormDict
): Promise<{ urls: string[] } | { error: string }> {
  // Images deja envoyees une par une via POST /api/uploads (le formulaire
  // client les transmet sous forme d'URLs pour rester sous la limite de
  // charge utile des Netlify Functions).
  const urls = parseUrlList(formData, 'uploadedImages');
  if (urls.length > 4) return { error: t.maxImages };

  // Repli : fichiers joints directement au Server Action (petits envois).
  const files = formData
    .getAll('images')
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (urls.length + files.length > 4) return { error: t.maxImages };

  for (const file of files) {
    const saved = await saveUpload(file);
    if ('error' in saved) {
      return { error: saved.error === 'size' ? t.tooLarge : t.uploadError };
    }
    urls.push(saved.url);
  }
  return { urls };
}

function parseKeepImages(formData: FormData): string[] {
  return parseUrlList(formData, 'keepImages').slice(0, 4);
}

function readFields(formData: FormData) {
  return {
    locale: String(formData.get('locale') ?? 'fr'),
    title: String(formData.get('title') ?? '').trim(),
    titleEn: String(formData.get('titleEn') ?? '').trim(),
    titleAr: String(formData.get('titleAr') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
    descriptionEn: String(formData.get('descriptionEn') ?? '').trim(),
    descriptionAr: String(formData.get('descriptionAr') ?? '').trim(),
    categoryId: String(formData.get('categoryId') ?? ''),
    city: String(formData.get('city') ?? '').trim(),
    price: Number(formData.get('price')),
    stock: Number(formData.get('stock'))
  };
}

export async function createProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const fields = readFields(formData);
  const t = dashboardDict(fields.locale).productForm;
  const user = await requireUser(fields.locale, ['ARTISAN']);

  if (!fields.title || !fields.description || !fields.categoryId || !fields.city) {
    return { error: t.required };
  }
  if (!Number.isFinite(fields.price) || fields.price < 1) return { error: t.priceError };
  if (!Number.isInteger(fields.stock) || fields.stock < 0) return { error: t.stockError };

  const category = await prisma.category.findUnique({ where: { id: fields.categoryId } });
  if (!category) return { error: t.noCategory };

  const uploads = await collectUploads(formData, t);
  if ('error' in uploads) return { error: uploads.error };
  if (uploads.urls.length > 4) return { error: t.maxImages };

  const priceCents = Math.round(fields.price * 100);

  await prisma.product.create({
    data: {
      slug: uniqueSlug(fields.title),
      title: fields.title,
      titleEn: fields.titleEn || null,
      titleAr: fields.titleAr || null,
      description: fields.description,
      descriptionEn: fields.descriptionEn || null,
      descriptionAr: fields.descriptionAr || null,
      priceCents,
      stock: fields.stock,
      city: fields.city,
      artisanId: user.id,
      categoryId: fields.categoryId,
      images: {
        create: uploads.urls.map((url, index) => ({ url, position: index }))
      }
    }
  });

  revalidatePath(`/${fields.locale}/tableau-de-bord/produits`);
  redirect(`/${fields.locale}/tableau-de-bord/produits?ok=created`);
}

export async function updateProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const fields = readFields(formData);
  const t = dashboardDict(fields.locale).productForm;
  const user = await requireUser(fields.locale, ['ARTISAN']);
  const productId = String(formData.get('productId') ?? '');

  if (!fields.title || !fields.description || !fields.categoryId || !fields.city) {
    return { error: t.required };
  }
  if (!Number.isFinite(fields.price) || fields.price < 1) return { error: t.priceError };
  if (!Number.isInteger(fields.stock) || fields.stock < 0) return { error: t.stockError };

  const product = await prisma.product.findFirst({ where: { id: productId, artisanId: user.id } });
  if (!product) return { error: t.required };

  const category = await prisma.category.findUnique({ where: { id: fields.categoryId } });
  if (!category) return { error: t.noCategory };

  const uploads = await collectUploads(formData, t);
  if ('error' in uploads) return { error: uploads.error };

  const keepImages = parseKeepImages(formData);
  const allImages = [...keepImages, ...uploads.urls];
  if (allImages.length > 4) return { error: t.maxImages };

  const priceCents = Math.round(fields.price * 100);

  await prisma.$transaction([
    prisma.product.update({
      where: { id: product.id },
      data: {
        title: fields.title,
        titleEn: fields.titleEn || null,
        titleAr: fields.titleAr || null,
        description: fields.description,
        descriptionEn: fields.descriptionEn || null,
        descriptionAr: fields.descriptionAr || null,
        priceCents,
        stock: fields.stock,
        city: fields.city,
        categoryId: fields.categoryId
      }
    }),
    prisma.productImage.deleteMany({ where: { productId: product.id } }),
    prisma.productImage.createMany({
      data: allImages.map((url, index) => ({ productId: product.id, url, position: index }))
    })
  ]);

  revalidatePath(`/${fields.locale}/tableau-de-bord/produits`);
  redirect(`/${fields.locale}/tableau-de-bord/produits?ok=updated`);
}

export async function deleteProduct(formData: FormData) {
  const locale = String(formData.get('locale') ?? 'fr');
  const productId = String(formData.get('productId') ?? '');
  const user = await requireUser(locale, ['ARTISAN']);

  await prisma.product.deleteMany({ where: { id: productId, artisanId: user.id } });
  revalidatePath(`/${locale}/tableau-de-bord/produits`);
  redirect(`/${locale}/tableau-de-bord/produits?ok=deleted`);
}

export async function updateStore(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = dashboardDict(locale).storeForm;
  const user = await requireUser(locale, ['ARTISAN']);

  const storeName = String(formData.get('storeName') ?? '').trim();
  const storeDescription = String(formData.get('storeDescription') ?? '').trim();
  const city = String(formData.get('city') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();

  if (!storeName) return { error: t.storeName };

  await prisma.user.update({
    where: { id: user.id },
    data: { storeName, storeDescription: storeDescription || null, city: city || null, phone: phone || null }
  });

  revalidatePath(`/${locale}/tableau-de-bord/boutique`);
  return { ok: true };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = dashboardDict(locale).storeForm;
  const user = await requireUser(locale, ['ARTISAN']);

  const current = String(formData.get('currentPassword') ?? '');
  const next = String(formData.get('newPassword') ?? '');

  const valid = await bcrypt.compare(current, user.passwordHash);
  if (!valid) return { error: t.wrongPassword };
  if (next.length < 8) return { error: dicts[(isLocale(locale) ? locale : 'fr') as Locale].auth.passwordShort };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(next, 10) }
  });

  return { ok: true };
}
