import Link from 'next/link';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { getCurrentUser } from '@/lib/auth';
import { formatPrice, retailPriceCents } from '@/lib/money';
import { localizedProduct } from '@/lib/catalog';
import { deleteProduct } from '@/lib/actions/products';
import { ConfirmButton } from '@/components/confirm-button';

export const dynamic = 'force-dynamic';

export default async function DashboardProductsPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { locale } = await params;
  const { ok } = await searchParams;
  const dict = getDictionary(locale);
  const t = dict.dashboard.productForm;
  const user = await getCurrentUser();

  if (!user) return null;

  const products = await prisma.product.findMany({
    where: { artisanId: user.id },
    include: {
      images: { orderBy: { position: 'asc' }, take: 1 },
      category: true
    },
    orderBy: { createdAt: 'desc' }
  });

  const banner =
    ok === 'created' ? t.created : ok === 'updated' ? t.updated : ok === 'deleted' ? t.deleted : null;

  return (
    <div className="space-y-5">
      {banner ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {banner}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-ink">{dict.dashboard.products}</h2>
        <Link href={`/${locale}/tableau-de-bord/produits/nouveau`} className="btn-primary btn-sm">
          <Plus size={15} /> {dict.dashboard.addProduct}
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <h3 className="font-serif text-xl text-ink">{dict.dashboard.noProducts}</h3>
          <p className="mt-2 max-w-sm text-sm text-ink-soft">{dict.dashboard.noProductsText}</p>
          <Link href={`/${locale}/tableau-de-bord/produits/nouveau`} className="btn-primary btn-sm mt-6">
            <Plus size={15} /> {dict.dashboard.addProduct}
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink/5 bg-sand-50 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-4 py-3 text-start font-semibold">{dict.dashboard.product}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.dashboard.stockLabel}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.dashboard.publicPrice}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.dashboard.netPrice}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.common.status}</th>
                  <th className="px-4 py-3 text-end font-semibold">{dict.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {products.map((product) => {
                  const text = localizedProduct(product, locale);
                  return (
                    <tr key={product.id} className="align-middle">
                      <td className="max-w-[260px] px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-sand-100">
                            {product.images[0] ? (
                              <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-ink">{text.title}</p>
                            <p className="truncate text-[10px] text-ink-muted">
                              {locale === 'ar'
                                ? product.category.nameAr
                                : locale === 'en'
                                  ? product.category.nameEn
                                  : product.category.nameFr}{' '}
                              · {product.city}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-xs text-ink-soft">{product.stock}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-ink">
                        {formatPrice(retailPriceCents(product.priceCents), locale)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-ink-soft">
                        {formatPrice(product.priceCents, locale)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] ${
                            product.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-sand-200 text-ink-soft'
                          }`}
                        >
                          {product.active ? dict.dashboard.active : dict.dashboard.inactive}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/${locale}/tableau-de-bord/produits/${product.id}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 text-ink-soft transition hover:border-ink/30 hover:text-ink"
                            aria-label={dict.common.edit}
                          >
                            <Pencil size={13} />
                          </Link>
                          <form action={deleteProduct}>
                            <input type="hidden" name="locale" value={locale} />
                            <input type="hidden" name="productId" value={product.id} />
                            <ConfirmButton
                              message={`${t.deleteTitle} ${t.deleteText}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 text-ink-soft transition hover:border-red-300 hover:text-red-600"
                            >
                              <Trash2 size={13} />
                            </ConfirmButton>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
