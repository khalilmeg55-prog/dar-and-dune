'use server';

import 'server-only';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { sendShippingUpdate } from '@/lib/email';

const STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export async function updateOrderStatus(formData: FormData) {
  const locale = String(formData.get('locale') ?? 'fr');
  await requireUser(locale, ['ADMIN']);

  const orderId = String(formData.get('orderId') ?? '');
  const status = String(formData.get('status') ?? '');
  const carrier = String(formData.get('carrier') ?? '').trim();
  const trackingNumber = String(formData.get('trackingNumber') ?? '').trim();
  const trackingUrl = String(formData.get('trackingUrl') ?? '').trim();

  if (!orderId || !STATUSES.includes(status)) {
    redirect(`/${locale}/admin?ok=error`);
  }

  const existing = await prisma.order.findUnique({ where: { id: orderId } });
  if (!existing) redirect(`/${locale}/admin?ok=error`);

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status,
      carrier: carrier || null,
      trackingNumber: trackingNumber || null,
      trackingUrl: trackingUrl || null,
      shippedAt: status === 'SHIPPED' ? existing.shippedAt ?? new Date() : existing.shippedAt
    },
    include: { items: true }
  });

  if (status === 'SHIPPED' && existing.status !== 'SHIPPED') {
    await sendShippingUpdate(updated);
  }

  revalidatePath(`/${locale}/admin`);
  redirect(`/${locale}/admin?ok=order`);
}
