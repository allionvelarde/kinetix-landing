'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { focusRing } from './ui';

const LINKS = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/bookings', label: 'Bookings' },
  { href: '/dashboard/handoffs', label: 'Handoffs' },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Portal" className="-mb-px flex gap-6">
      {LINKS.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-sm border-b-2 py-3 text-sm font-medium transition-colors ${focusRing} ${
              active ? 'border-blue-500 text-white' : 'border-transparent text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
