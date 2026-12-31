'use client';

import { useEffect, useRef } from 'react';
import { useCart } from '@/components/cart-provider';

export function ClearCart({ enabled }: { enabled: boolean }) {
  const { clear, ready } = useCart();
  const done = useRef(false);

  useEffect(() => {
    if (!enabled || !ready || done.current) return;
    done.current = true;
    clear();
  }, [enabled, ready, clear]);

  return null;
}
