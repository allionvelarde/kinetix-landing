import type { Metadata } from 'next';
import Link from 'next/link';
import { getBookings } from '@/lib/data';
import { requireSession } from '@/lib/session';
import { Agenda } from '../agenda';
import { EmptyState, focusRing, PageTitle, quietButton } from '../ui';

export const metadata: Metadata = { title: 'Bookings' };

const VIEWS = [
  { view: 'upcoming', label: 'Upcoming', href: '/dashboard/bookings' },
  { view: 'past', label: 'Past', href: '/dashboard/bookings?view=past' },
] as const;

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { timeZone } = await requireSession();
  const params = await searchParams;
  const view = params.view === 'past' ? 'past' : 'upcoming';
  const after = typeof params.after === 'string' ? params.after : undefined;
  const now = new Date();
  const { bookings, nextCursor } = await getBookings(view, now, after);
  const base = VIEWS.find((v) => v.view === view)!.href;

  return (
    <>
      <PageTitle title="Bookings" />
      <nav aria-label="Filter bookings" className="mb-8 flex w-fit rounded-md border border-white/10 p-0.5">
        {VIEWS.map((item) => (
          <Link
            key={item.view}
            href={item.href}
            aria-current={item.view === view ? 'page' : undefined}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${focusRing} ${
              item.view === view ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {bookings.length > 0 ? (
        <Agenda bookings={bookings} timeZone={timeZone} now={now} showNow={view === 'upcoming' && !after} />
      ) : view === 'upcoming' ? (
        <EmptyState title="No upcoming bookings">New bookings appear here as soon as they come in.</EmptyState>
      ) : (
        <EmptyState title="No past bookings">Bookings move here the day after they happen.</EmptyState>
      )}

      {(after || nextCursor) && (
        <div className="mt-10 flex gap-3">
          {after && (
            <Link href={base} className={quietButton}>
              Back to first page
            </Link>
          )}
          {nextCursor && (
            <Link href={`${base}${view === 'past' ? '&' : '?'}after=${nextCursor}`} className={quietButton}>
              Next page
            </Link>
          )}
        </div>
      )}
    </>
  );
}
