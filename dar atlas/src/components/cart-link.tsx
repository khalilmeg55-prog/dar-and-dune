'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCart } from './cart-provider';

export function CartLink({ locale, label }: { locale: string; label: string }) {
  const { count, ready } = useCart();

  return (
    <Link
      href={`/${locale}/panier`}
      aria-label={label}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-white/60 text-ink transition hover:border-ink/35 hover:bg-white"
    >
      <ShoppingBag size={17} strokeWidth={1.8} />
      {ready && count > 0 ? (
        <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-clay-500 px-1 text-[10px] font-bold text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
