import { prisma } from '@/lib/db';
import { getDictionary } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { formatDate, formatPrice } from '@/lib/money';
import { StatusBadge } from '@/components/status-badge';

export const dynamic = 'force-dynamic';

type OrderRow = {
  id: string;
  createdAt: Date;
  status: string;
  fullName: string;
  titles: string[];
  quantity: number;
  earnings: number;
};

export default async function DashboardOrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const user = await requireUser(locale, ['ARTISAN']);

  const items = await prisma.orderItem.findMany({
    where: { artisanId: user.id },
    include: { order: true },
    orderBy: { order: { createdAt: 'desc' } },
    take: 300
  });

  const grouped = new Map<string, OrderRow>();
  for (const item of items) {
    const existing = grouped.get(item.orderId);
    if (existing) {
      existing.titles.push(item.title);
      existing.quantity += item.quantity;
      existing.earnings += item.artisanNetCents;
    } else {
      grouped.set(item.orderId, {
        id: item.orderId,
        createdAt: item.order.createdAt,
        status: item.order.status,
        fullName: item.order.fullName,
        titles: [item.title],
        quantity: item.quantity,
        earnings: item.artisanNetCents
      });
    }
  }
  const orders = [...grouped.values()];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl text-ink">{dict.dashboard.orders}</h2>
        <p className="mt-1 text-sm text-ink-soft">{dict.dashboard.noOrdersText}</p>
      </div>

      {orders.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <h3 className="font-serif text-xl text-ink">{dict.dashboard.noOrders}</h3>
          <p className="mt-2 max-w-sm text-sm text-ink-soft">{dict.dashboard.noOrdersText}</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-ink/5 bg-sand-50 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-4 py-3 text-start font-semibold">{dict.dashboard.orders}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.dashboard.product}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.dashboard.customer}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.common.date}</th>
                  <th className="px-3 py-3 text-start font-semibold">{dict.common.status}</th>
                  <th className="px-4 py-3 text-end font-semibold">{dict.dashboard.earnings}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {orders.map((order) => (
                  <tr key={order.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 font-serif text-xs font-semibold text-ink">
                      #{order.id.slice(-8).toUpperCase()}
                    </td>
                    <td className="max-w-[240px] px-3 py-3 text-xs text-ink-soft">
                      <p className="line-clamp-2">{order.titles.join(', ')}</p>
                      <p className="mt-0.5 text-[10px] text-ink-muted">
                        {dict.common.itemsCount.replace('{count}', String(order.quantity))}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{order.fullName}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-ink-muted">
                      {formatDate(order.createdAt, locale)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={order.status} dict={dict} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-end text-xs font-semibold text-ink">
                      {formatPrice(order.earnings, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
