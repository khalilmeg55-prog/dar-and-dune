import Link from 'next/link';
import { Banknote, Clock3, Package, Plus, ShoppingBag } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { interpolate } from '@/lib/i18n/config';
import { getCurrentUser } from '@/lib/auth';
import { formatDate, formatPrice, COMMISSION_SHARE } from '@/lib/money';
import { localizedProduct } from '@/lib/catalog';
import { StatusBadge } from '@/components/status-badge';

export const dynamic = 'force-dynamic';

const PAID_STATUSES = ['PAID', 'SHIPPED', 'DELIVERED'];

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const user = await getCurrentUser();

  if (!user) return null;

  const [products, items] = await Promise.all([
    prisma.product.findMany({
      where: { artisanId: user.id },
      include: { images: { orderBy: { position: 'asc' }, take: 1 } },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.orderItem.findMany({
      where: { artisanId: user.id },
      include: { order: true },
      orderBy: { order: { createdAt: 'desc' } },
      take: 200
    })
  ]);

  const paidItems = items.filter((item) => PAID_STATUSES.includes(item.order.status));
  const revenue = paidItems.reduce((sum, item) => sum + item.artisanNetCents, 0);
  const paidOrders = new Set(paidItems.map((item) => item.orderId));
  const pendingOrders = new Set(
    items.filter((item) => item.order.status === 'PENDING').map((item) => item.orderId)
  );

  const stats = [
    { icon: Banknote, label: dict.dashboard.revenue, value: formatPrice(revenue, locale) },
    { icon: ShoppingBag, label: dict.dashboard.ordersCount, value: String(paidOrders.size) },
    {
      icon: Package,
      label: dict.dashboard.productsCount,
      value: `${products.filter((product) => product.active).length}/${products.length}`
    },
    { icon: Clock3, label: dict.dashboard.pendingOrders, value: String(pendingOrders.size) }
  ];

  const recent = items.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-clay-50 text-clay-600">
              <stat.icon size={18} strokeWidth={1.8} />
            </span>
            <p className="mt-3 font-serif text-2xl font-semibold text-ink">{stat.value}</p>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
        <div className="rounded-2xl border border-gold-400/30 bg-gold-100/40 p-5 text-xs leading-relaxed text-ink-soft">
          <p className="font-semibold uppercase tracking-[0.14em] text-gold-600">
            {dict.dashboard.profit}
          </p>
          <p className="mt-2">
            {interpolate(dict.dashboard.commissionNote, {
              share: Math.round(COMMISSION_SHARE * 100)
            })}
          </p>
        </div>
        <Link href={`/${locale}/tableau-de-bord/produits/nouveau`} className="btn-primary self-start">
          <Plus size={16} /> {dict.dashboard.addProduct}
        </Link>
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink/5 px-5 py-4">
          <h2 className="font-serif text-xl font-semibold text-ink">{dict.dashboard.orders}</h2>
          <Link href={`/${locale}/tableau-de-bord/commandes`} className="text-xs font-semibold text-clay-600">
            {dict.common.viewAll}
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-serif text-lg text-ink">{dict.dashboard.noOrders}</p>
            <p className="mt-1 text-xs text-ink-muted">{dict.dashboard.noOrdersText}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-5 py-3 text-start font-semibold">{dict.dashboard.product}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.dashboard.customer}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.common.date}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.common.status}</th>
                  <th className="px-5 py-3 text-end font-semibold">{dict.dashboard.earnings}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {recent.map((item) => (
                  <tr key={item.id}>
                    <td className="max-w-[220px] px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-sand-100">
                          {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                        </div>
                        <span className="truncate text-xs font-medium text-ink">{item.title}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{item.order.fullName}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-ink-muted">
                      {formatDate(item.order.createdAt, locale)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={item.order.status} dict={dict} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-end text-xs font-semibold text-ink">
                      {formatPrice(item.artisanNetCents, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-ink">{dict.dashboard.products}</h2>
          <Link href={`/${locale}/tableau-de-bord/produits`} className="text-xs font-semibold text-clay-600">
            {dict.common.viewAll}
          </Link>
        </div>
        {products.length === 0 ? (
          <div className="card px-5 py-10 text-center">
            <p className="font-serif text-lg text-ink">{dict.dashboard.noProducts}</p>
            <p className="mt-1 text-xs text-ink-muted">{dict.dashboard.noProductsText}</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {products.slice(0, 4).map((product) => {
              const text = localizedProduct(product, locale);
              return (
                <Link
                  key={product.id}
                  href={`/${locale}/tableau-de-bord/produits/${product.id}`}
                  className="card flex items-center gap-3 p-3 transition hover:border-clay-500/40"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sand-100">
                    {product.images[0] ? (
                      <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{text.title}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {dict.dashboard.stockLabel}: {product.stock} · {dict.dashboard.netPrice}:{' '}
                      {formatPrice(product.priceCents, locale)}
                    </p>
                  </div>
                  <StatusBadge
                    status={product.active ? 'PAID' : 'CANCELLED'}
                    dict={dict}
                    label={product.active ? dict.dashboard.active : dict.dashboard.inactive}
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
