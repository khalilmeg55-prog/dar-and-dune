'use server';

import { prisma } from '@/lib/db';
import { dicts } from '@/lib/i18n/dictionaries';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { invoicePath } from '@/lib/invoice';

export type TrackedOrder = {
  id: string;
  short: string;
  status: string;
  createdAt: string;
  totalCents: number;
  city: string;
  country: string;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  itemsCount: number;
  invoicePath: string;
};

export type TrackState = { error?: string; order?: TrackedOrder };

export async function trackOrder(_prev: TrackState, formData: FormData): Promise<TrackState> {
  const locale = String(formData.get('locale') ?? 'fr');
  const t = dicts[(isLocale(locale) ? locale : 'fr') as Locale].tracking;
  const rawCode = String(formData.get('orderNumber') ?? '');
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();
  const code = rawCode.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

  if (code.length < 4 || !email) return { error: t.notFound };

  const order = await prisma.order.findFirst({
    where: { id: { endsWith: code } },
    include: { items: true },
    orderBy: { createdAt: 'desc' }
  });

  if (!order || order.email.toLowerCase() !== email) return { error: t.notFound };

  return {
    order: {
      id: order.id,
      short: order.id.slice(-8).toUpperCase(),
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      totalCents: order.totalCents,
      city: order.city,
      country: order.country,
      carrier: order.carrier,
      trackingNumber: order.trackingNumber,
      trackingUrl: order.trackingUrl,
      itemsCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      invoicePath: invoicePath(order.id)
    }
  };
}
