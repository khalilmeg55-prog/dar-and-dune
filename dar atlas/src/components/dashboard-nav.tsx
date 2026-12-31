'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CreditCard, LayoutDashboard, Package, ShoppingBag, Store } from 'lucide-react';
import type { Dictionary } from '@/lib/i18n/dictionaries';

export function DashboardNav({
  locale,
  dict
}: {
  locale: string;
  dict: Dictionary;
}) {
  const pathname = usePathname() || '';
  const base = `/${locale}/tableau-de-bord`;

  const links = [
    { href: base, label: dict.dashboard.overview, icon: LayoutDashboard, exact: true },
    { href: `${base}/produits`, label: dict.dashboard.products, icon: Package },
    { href: `${base}/commandes`, label: dict.dashboard.orders, icon: ShoppingBag },
    { href: `${base}/boutique`, label: dict.dashboard.store, icon: Store },
    { href: `${base}/paiements`, label: dict.dashboard.payments, icon: CreditCard }
  ];

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {links.map((link) => {
        const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium transition ${
              active
                ? 'bg-ink text-sand-50'
                : 'text-ink-soft hover:bg-white hover:text-ink lg:bg-transparent'
            }`}
          >
            <link.icon size={16} strokeWidth={1.8} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
