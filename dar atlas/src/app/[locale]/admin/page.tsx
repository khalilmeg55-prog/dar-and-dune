import Link from 'next/link';
import { Banknote, Package, ShoppingBag, Store, TrendingUp, Users } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { formatDate, formatNumber, formatPrice, vatBreakdown } from '@/lib/money';
import { StatusBadge } from '@/components/status-badge';
import { updateOrderStatus } from '@/lib/actions/admin';

export const dynamic = 'force-dynamic';

const PAID_STATUSES = ['PAID', 'SHIPPED', 'DELIVERED'];
const STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default async function AdminPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { locale } = await params;
  const { ok } = await searchParams;
  const dict = getDictionary(locale);
  await requireUser(locale, ['ADMIN']);

  const [ordersCount, paidAgg, platformItems, artisansCount, customersCount, productsCount, orders, artisans] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({ where: { status: { in: PAID_STATUSES } }, _sum: { totalCents: true } }),
      prisma.orderItem.findMany({
        where: { order: { status: { in: PAID_STATUSES } } },
        select: { unitPriceCents: true, artisanNetCents: true, quantity: true }
      }),
      prisma.user.count({ where: { role: 'ARTISAN' } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count(),
      prisma.order.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' }, take: 40 }),
      prisma.user.findMany({
        where: { role: 'ARTISAN' },
        include: { _count: { select: { products: true } } },
        orderBy: { createdAt: 'asc' },
        take: 30
      })
    ]);

  const revenue = paidAgg._sum.totalCents ?? 0;
  const margin = platformItems.reduce(
    (sum, item) =>
      sum + (vatBreakdown(item.unitPriceCents).netCents - item.artisanNetCents) * item.quantity,
    0
  );

  const stats = [
    { icon: ShoppingBag, label: dict.admin.ordersCount, value: formatNumber(ordersCount, locale) },
    { icon: Banknote, label: dict.admin.revenue, value: formatPrice(revenue, locale) },
    { icon: TrendingUp, label: dict.admin.platformMargin, value: formatPrice(margin, locale) },
    { icon: Store, label: dict.admin.artisansCount, value: formatNumber(artisansCount, locale) },
    { icon: Users, label: dict.admin.customersCount, value: formatNumber(customersCount, locale) },
    { icon: Package, label: dict.admin.productsCount, value: formatNumber(productsCount, locale) }
  ];

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <p className="eyebrow">Dar &amp; Dune</p>
          <h1 className="mt-2 font-serif text-3xl text-ink">{dict.admin.title}</h1>
          <p className="mt-1 text-xs text-ink-muted">{dict.admin.subtitle}</p>
        </div>
        <Link href={`/${locale}`} className="btn-outline btn-sm">
          {dict.common.back}
        </Link>
      </header>

      {ok === 'order' ? (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {dict.admin.orderUpdated}
        </p>
      ) : null}
      {ok === 'error' ? (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {dict.common.error}
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-clay-50 text-clay-600">
              <stat.icon size={16} strokeWidth={1.8} />
            </span>
            <p className="mt-2.5 font-serif text-xl font-semibold text-ink">{stat.value}</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <section id="orders" className="mt-8">
        <h2 className="font-serif text-2xl text-ink">{dict.admin.allOrders}</h2>
        <div className="card mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-ink/5 bg-sand-50 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-4 py-3 text-start font-semibold">{dict.admin.orders}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.admin.customer}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.admin.product}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.admin.date}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.admin.total}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.admin.platformMargin}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.admin.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {orders.map((order) => {
                  const orderMargin = order.items.reduce(
                    (sum, item) =>
                      sum +
                      (vatBreakdown(item.unitPriceCents).netCents - item.artisanNetCents) * item.quantity,
                    0
                  );
                  return (
                    <tr key={order.id} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className="font-serif text-xs font-semibold text-ink">
                          #{order.id.slice(-8).toUpperCase()}
                        </p>
                        <StatusBadge status={order.status} dict={dict} />
                      </td>
                      <td className="px-3 py-3 text-xs text-ink-soft">
                        <p className="font-medium text-ink">{order.fullName}</p>
                        <p className="text-[10px] text-ink-muted">{order.email}</p>
                        <p className="text-[10px] text-ink-muted">
                          {order.city}, {order.country}
                        </p>
                      </td>
                      <td className="max-w-[220px] px-3 py-3 text-xs text-ink-soft">
                        <p>{dict.common.itemsCount.replace('{count}', String(order.items.length))}</p>
                        <p className="mt-0.5 line-clamp-2 text-[10px] text-ink-muted">
                          {order.items.map((item) => item.title).join(', ')}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-ink-muted">
                        {formatDate(order.createdAt, locale)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-ink">
                        {formatPrice(order.totalCents, locale)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-gold-600">
                        {formatPrice(orderMargin, locale)}
                      </td>
                      <td className="px-3 py-3">
                        <form action={updateOrderStatus} className="space-y-1.5">
                          <input type="hidden" name="locale" value={locale} />
                          <input type="hidden" name="orderId" value={order.id} />
                          <div className="flex items-center gap-1.5">
                            <select
                              name="status"
                              defaultValue={order.status}
                              className="rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-[11px] text-ink"
                            >
                              {STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {dict.orders[status as keyof typeof dict.orders]}
                                </option>
                              ))}
                            </select>
                            <button type="submit" className="btn-dark btn-sm px-2.5 py-1.5">
                              {dict.admin.saveZone}
                            </button>
                          </div>
                          <input
                            name="carrier"
                            defaultValue={order.carrier ?? ''}
                            placeholder={dict.tracking.carrier}
                            className="w-40 rounded-lg border border-ink/15 bg-white px-2 py-1 text-[10px] text-ink"
                          />
                          <input
                            name="trackingNumber"
                            defaultValue={order.trackingNumber ?? ''}
                            placeholder={dict.tracking.trackingNumber}
                            className="w-40 rounded-lg border border-ink/15 bg-white px-2 py-1 text-[10px] text-ink"
                          />
                          <input
                            name="trackingUrl"
                            type="url"
                            defaultValue={order.trackingUrl ?? ''}
                            placeholder="https://…"
                            className="w-40 rounded-lg border border-ink/15 bg-white px-2 py-1 text-[10px] text-ink"
                          />
                        </form>
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-ink-muted">
                      {dict.admin.noOrders}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mt-10 pb-6">
        <h2 className="font-serif text-2xl text-ink">{dict.admin.artisansTitle}</h2>
        <div className="card mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-ink/5 bg-sand-50 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-4 py-3 text-start font-semibold">{dict.common.artisan}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.common.city}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.common.email}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.admin.productsCount}</th>
                  <th className="px-4 py-3 text-end font-semibold">{dict.admin.view}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {artisans.map((artisan) => (
                  <tr key={artisan.id}>
                    <td className="px-4 py-3 text-xs font-semibold text-ink">
                      {artisan.storeName ?? artisan.name}
                      <span className="block text-[10px] font-normal text-ink-muted">{artisan.name}</span>
                    </td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{artisan.city ?? '—'}</td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{artisan.email}</td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{artisan._count.products}</td>
                    <td className="px-4 py-3 text-end">
                      {artisan.storeSlug ? (
                        <Link
                          href={`/${locale}/artisans/${artisan.storeSlug}`}
                          className="text-xs font-semibold text-clay-600 hover:underline"
                        >
                          {dict.admin.view}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
                {artisans.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">
                      {dict.admin.noArtisans}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
