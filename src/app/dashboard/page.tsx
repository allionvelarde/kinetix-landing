import Link from 'next/link';
import { summarize } from '@/lib/automation';
import { getAutomation, getOpenHandoffs, getWeekAgenda } from '@/lib/data';
import { requireSession } from '@/lib/session';
import { dayKey, formatDay } from '@/lib/time';
import { Agenda } from './agenda';
import { HandoffList } from './handoff-list';
import { EmptyState, focusRing, PageTitle, StatusDot } from './ui';

const count = (n: number, one: string, many: string) => `${n === 0 ? 'No' : n} ${n === 1 ? one : many}`;

export default async function OverviewPage() {
  const { timeZone } = await requireSession();
  const now = new Date();
  const [bookings, handoffs, automation] = await Promise.all([
    getWeekAgenda(now),
    getOpenHandoffs(),
    getAutomation(),
  ]);
  const summary = summarize(automation);
  const waiting = handoffs.filter((handoff) => !handoff.repliedAt);

  const leftToday = bookings.filter(
    (b) =>
      b.status === 'confirmed' &&
      b.startsAt >= now.toISOString() &&
      dayKey(new Date(b.startsAt), timeZone) === dayKey(now, timeZone),
  ).length;

  return (
    <>
      <PageTitle title={formatDay(now, timeZone, now)}>
        {count(leftToday, 'booking', 'bookings')} left today,{' '}
        {count(waiting.length, 'customer', 'customers').toLowerCase()} waiting for a reply
      </PageTitle>

      <section
        aria-label="Automation status"
        className="mb-12 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-y border-white/10 py-4 text-sm leading-6"
      >
        <p className="flex items-baseline gap-2.5 font-medium text-white">
          <StatusDot tone={summary.tone} />
          {summary.label}
        </p>
        <p className="text-zinc-400">{summary.detail}</p>
        <Link
          href="/dashboard/automation"
          className={`rounded text-blue-400 transition-colors hover:text-blue-300 sm:ml-auto ${focusRing}`}
        >
          Manage<span className="sr-only"> automation</span>
        </Link>
      </section>

      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Next 7 days" className="min-w-0">
          {bookings.length > 0 ? (
            <Agenda bookings={bookings} timeZone={timeZone} now={now} showNow />
          ) : (
            <EmptyState title="Nothing booked in the next 7 days">
              New bookings appear here as soon as they come in.
            </EmptyState>
          )}
        </section>

        {/* First on small screens: someone is waiting. */}
        <section className="min-w-0 max-lg:order-first">
          <h2 className="mb-3 text-[15px] font-semibold text-white">Waiting for a reply</h2>
          {waiting.length > 0 ? (
            <HandoffList handoffs={waiting} now={now} />
          ) : (
            <p className="border-y border-white/10 py-5 text-sm leading-6 text-zinc-400">
              No one is waiting. Conversations that need your team show up here.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
