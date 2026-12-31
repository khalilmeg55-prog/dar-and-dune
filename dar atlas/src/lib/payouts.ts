import 'server-only';
import { prisma } from './db';
import { getStripe } from './stripe';

export async function syncPayouts(orderId: string): Promise<void> {
  const stripe = getStripe();
  if (!stripe) return;

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.status === 'PENDING' || order.status === 'CANCELLED') return;
  if (order.paymentProvider && order.paymentProvider !== 'STRIPE') return;

  const totals = new Map<string, number>();
  for (const item of order.items) {
    totals.set(item.artisanId, (totals.get(item.artisanId) ?? 0) + item.artisanNetCents * item.quantity);
  }

  for (const [artisanId, amountCents] of totals) {
    const artisan = await prisma.user.findUnique({ where: { id: artisanId } });
    if (!artisan?.stripeAccountId || !artisan.stripeOnboarded) continue;

    const existing = await prisma.payout.findUnique({
      where: { orderId_artisanId: { orderId, artisanId } }
    });
    if (existing?.status === 'SENT') continue;
    if (existing && existing.provider !== 'STRIPE') continue;

    const payout =
      existing ??
      (await prisma.payout.create({
        data: { orderId, artisanId, amountCents, status: 'PROCESSING', provider: 'STRIPE' }
      }));

    if (existing && existing.amountCents !== amountCents) {
      await prisma.payout.update({ where: { id: payout.id }, data: { amountCents } });
    }

    try {
      const transfer = await stripe.transfers.create(
        {
          amount: amountCents,
          currency: 'eur',
          destination: artisan.stripeAccountId,
          transfer_group: order.id,
          metadata: { orderId, artisanId }
        },
        { idempotencyKey: `transfer_${order.id}_${artisanId}` }
      );
      await prisma.payout.update({
        where: { id: payout.id },
        data: { status: 'SENT', stripeTransferId: transfer.id, error: null }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 500) : 'transfer_failed';
      await prisma.payout.update({
        where: { id: payout.id },
        data: { status: 'FAILED', error: message }
      });
      console.error('Payout transfer failed', orderId, artisanId, error);
    }
  }
}

export async function syncArtisanPendingPayouts(artisanId: string): Promise<void> {
  const orders = await prisma.order.findMany({
    where: {
      status: { in: ['PAID', 'SHIPPED', 'DELIVERED'] },
      OR: [{ paymentProvider: 'STRIPE' }, { paymentProvider: null }],
      items: { some: { artisanId } },
      payouts: { none: { artisanId, status: 'SENT', provider: 'STRIPE' } }
    },
    select: { id: true },
    orderBy: { createdAt: 'desc' },
    take: 20
  });

  for (const order of orders) {
    await syncPayouts(order.id);
  }
}

async function recordPendingPayouts(orderId: string, provider: 'CHARIPAY' | 'PAYPAL'): Promise<void> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.status === 'PENDING' || order.status === 'CANCELLED') return;

  const totals = new Map<string, number>();
  for (const item of order.items) {
    totals.set(item.artisanId, (totals.get(item.artisanId) ?? 0) + item.artisanNetCents * item.quantity);
  }

  for (const [artisanId, amountCents] of totals) {
    const existing = await prisma.payout.findUnique({
      where: { orderId_artisanId: { orderId, artisanId } }
    });

    if (existing) {
      if (existing.status !== 'SENT' && existing.amountCents !== amountCents) {
        await prisma.payout.update({ where: { id: existing.id }, data: { amountCents } });
      }
      continue;
    }

    await prisma.payout.create({
      data: { orderId, artisanId, amountCents, status: 'PENDING', provider }
    });
  }
}

export async function recordChariPayPayouts(orderId: string): Promise<void> {
  return recordPendingPayouts(orderId, 'CHARIPAY');
}

export async function recordPayPalPayouts(orderId: string): Promise<void> {
  return recordPendingPayouts(orderId, 'PAYPAL');
}
