import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { ProductForm } from '@/components/product-form';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.dashboard.productForm.editTitle };
}

export default async function EditProductPage({
  params
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const dict = getDictionary(locale);
  const user = await requireUser(locale, ['ARTISAN']);
  const t = dict.dashboard.productForm;

  const [product, categories] = await Promise.all([
    prisma.product.findFirst({
      where: { id, artisanId: user.id },
      include: { images: { orderBy: { position: 'asc' } } }
    }),
    prisma.category.findMany({ orderBy: { position: 'asc' } })
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl text-ink">{t.editTitle}</h2>
        <p className="mt-1 text-sm text-ink-soft">{t.editSubtitle}</p>
      </div>

      <ProductForm
        locale={locale}
        dict={dict}
        mode="edit"
        categories={categories}
        product={{
          id: product.id,
          slug: product.slug,
          title: product.title,
          titleEn: product.titleEn ?? '',
          titleAr: product.titleAr ?? '',
          description: product.description,
          descriptionEn: product.descriptionEn ?? '',
          descriptionAr: product.descriptionAr ?? '',
          priceCents: product.priceCents,
          stock: product.stock,
          city: product.city,
          categoryId: product.categoryId,
          images: product.images.map((image) => ({ url: image.url }))
        }}
      />
    </div>
  );
}
