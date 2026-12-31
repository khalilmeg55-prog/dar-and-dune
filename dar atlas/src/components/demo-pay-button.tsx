'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { interpolate } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export function DemoPayButton({
  orderId,
  locale,
  dict,
  totalLabel
}: {
  orderId: string;
  locale: string;
  dict: Dictionary;
  totalLabel: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/checkout/demo-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId })
      });
      if (!response.ok) {
        setError(dict.checkout.errorGeneric);
        setLoading(false);
        return;
      }
      router.push(`/${locale}/commande/merci?order=${orderId}&demo=1`);
    } catch {
      setError(dict.checkout.errorGeneric);
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={pay} disabled={loading} className="btn-primary w-full">
        {loading ? dict.demo.paying : interpolate(dict.demo.button, { total: totalLabel })}
      </button>
      {error ? <p className="mt-3 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
