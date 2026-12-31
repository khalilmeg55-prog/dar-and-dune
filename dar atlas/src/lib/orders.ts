import 'server-only';
import { prisma } from './db';
import type { CartLine } from './cart';
import { retailPriceCents } from './money';
import { sendOrderConfirmation } from './email';

export type ValidatedItem = {
  productId: string;
  slug: string;
  artisanId: string;
  title: string;
  image: string | null;
  unitPriceCents: number;
  artisanNetCents: number;
  quantity: number;
  stock: number;
};

export type CartValidation =
  | { ok: true; items: ValidatedItem[]; subtotalCents: number }
  | { ok: false; error: 'empty' | 'unavailable' };

export async function validateCart(lines: CartLine[]): Promise<CartValidation> {
  const clean = lines.filter((line) => line.qty > 0).slice(0, 40);
  if (clean.length === 0) return { ok: false, error: 'empty' };

  const products = await prisma.product.findMany({
    where: { id: { in: clean.map((line) => line.id) }, active: true },
    include: { images: { orderBy: { position: 'asc' }, take: 1 } }
  });

  if (products.length !== clean.length) return { ok: false, error: 'unavailable' };

  const items: ValidatedItem[] = [];
  for (const line of clean) {
    const product = products.find((p) => p.id === line.id);
    if (!product) return { ok: false, error: 'unavailable' };
    if (product.stock < 1) return { ok: false, error: 'unavailable' };
    const quantity = Math.min(line.qty, product.stock, 10);
    items.push({
      productId: product.id,
      slug: product.slug,
      artisanId: product.artisanId,
      title: product.title,
      image: product.images[0]?.url ?? null,
      unitPriceCents: retailPriceCents(product.priceCents),
      artisanNetCents: product.priceCents * quantity,
      quantity,
      stock: product.stock
    });
  }

  const subtotalCents = items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
  return { ok: true, items, subtotalCents };
}

export async function markOrderPaid(orderId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return { order: null, changed: false };
    if (order.status !== 'PENDING') return { order, changed: false };

    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status: 'PAID', paidAt: new Date() },
      include: { items: true }
    });

    for (const item of order.items) {
      if (!item.productId) continue;
      await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } }
      });
    }

    return { order: updated, changed: true };
  });

  if (result.changed && result.order) {
    await sendOrderConfirmation(result.order);
  }

  return result.order;
}
