'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CART_KEY, MAX_QTY, parseCart, type CartLine } from '@/lib/cart';

type CartContextValue = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLines(parseCart(window.localStorage.getItem(CART_KEY)));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
  }, [lines, ready]);

  useEffect(() => {
    if (!ready) return;
    function onStorage(event: StorageEvent) {
      if (event.key === CART_KEY) setLines(parseCart(event.newValue));
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [ready]);

  const value = useMemo<CartContextValue>(() => {
    const add = (id: string, qty = 1) => {
      setLines((current) => {
        const existing = current.find((line) => line.id === id);
        if (existing) {
          return current.map((line) =>
            line.id === id ? { ...line, qty: Math.min(line.qty + qty, MAX_QTY) } : line
          );
        }
        return [...current, { id, qty: Math.min(Math.max(qty, 1), MAX_QTY) }];
      });
    };

    const setQty = (id: string, qty: number) => {
      if (qty <= 0) {
        setLines((current) => current.filter((line) => line.id !== id));
        return;
      }
      setLines((current) =>
        current.map((line) => (line.id === id ? { ...line, qty: Math.min(qty, MAX_QTY) } : line))
      );
    };

    const remove = (id: string) => setLines((current) => current.filter((line) => line.id !== id));
    const clear = () => setLines([]);
    const count = lines.reduce((sum, line) => sum + line.qty, 0);

    return { lines, ready, count, add, setQty, remove, clear };
  }, [lines, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
