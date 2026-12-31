import { randomBytes } from 'node:crypto';

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function uniqueSlug(base: string): string {
  const clean = slugify(base) || 'piece';
  return `${clean}-${randomBytes(3).toString('hex')}`;
}
