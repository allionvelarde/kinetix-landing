'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { focusRing } from './ui';

const LINKS = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/bookings', label: 'Bookings' },
  { href: '/dashboard/handoffs', label: 'Handoffs' },
  { href: '/dashboard/automation', label: 'Automation' },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Portal" className="-mb-px flex gap-4 sm:gap-6">
      {LINKS.map(({ href, label }) => {
        const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? 'page' : active ? 'true' : undefined}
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
