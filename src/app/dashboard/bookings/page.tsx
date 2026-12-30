import type { Metadata } from 'next';
import Link from 'next/link';
import { getBookings } from '@/lib/data';
import { requireSession } from '@/lib/session';
import { Agenda } from '../agenda';
import { EmptyState, PageTitle, quietButton } from '../ui';
import { BOOKING_VIEWS, BookingViews } from './views';

export const metadata: Metadata = { title: 'Bookings' };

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
  const base = BOOKING_VIEWS[view].href;

  return (
    <>
      <PageTitle title="Bookings" />
      <BookingViews current={view} />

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
