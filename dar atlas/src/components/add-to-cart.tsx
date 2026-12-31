'use client';

import { useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from './cart-provider';

type Labels = {
  add: string;
  added: string;
  outOfStock: string;
  quantity: string;
};

export function AddToCart({
  productId,
  stock,
  labels
}: {
  productId: string;
  stock: number;
  labels: Labels;
}) {
  const { add } = useCart();
  const max = Math.min(stock, 10);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (stock < 1) {
    return (
      <button type="button" disabled className="btn-primary w-full cursor-not-allowed opacity-60">
        {labels.outOfStock}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="flex items-center justify-between rounded-full border border-ink/15 bg-white px-2 py-1.5 sm:w-36">
        <button
          type="button"
          onClick={() => setQty((value) => Math.max(1, value - 1))}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-sand-100"
          aria-label="-"
        >
          <Minus size={14} />
        </button>
        <span className="min-w-8 text-center text-sm font-semibold" aria-label={labels.quantity}>
          {qty}
        </span>
        <button
          type="button"
          onClick={() => setQty((value) => Math.min(max, value + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition hover:bg-sand-100"
          aria-label="+"
        >
          <Plus size={14} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          add(productId, qty);
          setAdded(true);
          window.setTimeout(() => setAdded(false), 1800);
        }}
        className="btn-primary flex-1"
      >
        {added ? <Check size={17} /> : <ShoppingBag size={17} />}
        {added ? labels.added : labels.add}
      </button>
    </div>
  );
}
