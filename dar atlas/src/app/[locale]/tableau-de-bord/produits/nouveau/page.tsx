import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { ProductForm } from '@/components/product-form';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.dashboard.productForm.newTitle };
}

export default async function NewProductPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  await requireUser(locale, ['ARTISAN']);
  const t = dict.dashboard.productForm;

  const categories = await prisma.category.findMany({ orderBy: { position: 'asc' } });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl text-ink">{t.newTitle}</h2>
        <p className="mt-1 text-sm text-ink-soft">{t.newSubtitle}</p>
      </div>

      <ProductForm locale={locale} dict={dict} mode="create" categories={categories} />
    </div>
  );
}
