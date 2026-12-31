export type CartLine = { id: string; qty: number };

export const CART_KEY = 'souk-atlas-cart';
export const MAX_QTY = 10;

export function parseCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (line): line is CartLine =>
          line && typeof line.id === 'string' && typeof line.qty === 'number' && line.qty > 0
      )
      .map((line) => ({ id: line.id, qty: Math.min(Math.floor(line.qty), MAX_QTY) }));
  } catch {
    return [];
  }
}
