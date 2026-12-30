import Link from 'next/link';
import { focusRing } from '../ui';

export const BOOKING_VIEWS = {
  upcoming: { label: 'Upcoming', href: '/dashboard/bookings' },
  past: { label: 'Past', href: '/dashboard/bookings?view=past' },
  closed: { label: 'Closed days', href: '/dashboard/bookings/closed' },
};

export function BookingViews({ current }: { current: keyof typeof BOOKING_VIEWS }) {
  return (
    <nav aria-label="Booking views" className="mb-8 flex w-fit rounded-md border border-white/10 p-0.5">
      {Object.entries(BOOKING_VIEWS).map(([view, { label, href }]) => (
        <Link
          key={view}
          href={href}
          aria-current={view === current ? 'page' : undefined}
          className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${focusRing} ${
            view === current ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
