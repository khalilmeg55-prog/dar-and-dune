import type { Dictionary } from '@/lib/i18n/dictionaries';

const styles: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  PAID: 'bg-emerald-100 text-emerald-800',
  SHIPPED: 'bg-sky-100 text-sky-800',
  DELIVERED: 'bg-olive-100 text-olive-600',
  CANCELLED: 'bg-red-100 text-red-700'
};

export function StatusBadge({
  status,
  dict,
  label
}: {
  status: string;
  dict: Dictionary;
  label?: string;
}) {
  const text = label ?? dict.orders[status as keyof Dictionary['orders']] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] ${
        styles[status] ?? 'bg-sand-100 text-ink-soft'
      }`}
    >
      {text}
    </span>
  );
}
