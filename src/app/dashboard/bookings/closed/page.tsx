import type { Metadata } from 'next';
import { getClosures } from '@/lib/data';
import { requireSession } from '@/lib/session';
import { dayKey, formatDay, formatTime } from '@/lib/time';
import type { Closure } from '@/lib/types';
import { EmptyState, PageTitle } from '../../ui';
import { BookingViews } from '../views';
import { CloseTimeForm } from './close-time-form';
import { ReopenButton } from './reopen-button';

export const metadata: Metadata = { title: 'Closed days' };

function describe({ startsAt, endsAt }: Closure, timeZone: string, now: Date): { days: string; hours: string } {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const first = formatDay(start, timeZone, now);
  const last = formatDay(new Date(end.getTime() - 1), timeZone, now);
  const midnight = (date: Date) => dayKey(date, timeZone) !== dayKey(new Date(date.getTime() - 1), timeZone);
  return {
    days: first === last ? first : `${first} to ${last}`,
    hours: midnight(start) && midnight(end) ? 'All day' : `${formatTime(start, timeZone)} to ${formatTime(end, timeZone)}`,
  };
}

export default async function ClosedDaysPage() {
  const { timeZone } = await requireSession();
  const now = new Date();
  const closures = await getClosures(now);

  return (
    <>
      <PageTitle title="Bookings" />
      <BookingViews current="closed" />

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="max-w-[560px] lg:order-last">
          <h2 className="text-[15px] font-semibold text-white">Close a day or some hours</h2>
          <p className="mb-6 mt-1.5 text-sm leading-6 text-zinc-400">
            Customers can’t book these times through Messenger. Bookings you already have stay as they are.
          </p>
          <CloseTimeForm today={dayKey(now, timeZone)} timeZone={timeZone} />
        </section>

        <section>
          <h2 className="border-b border-white/10 pb-3 text-[15px] font-semibold text-white">Coming up</h2>
          {closures.length > 0 ? (
            <ul className="divide-y divide-white/[0.07]">
              {closures.map((closure) => {
                const { days, hours } = describe(closure, timeZone, now);
                return (
                  <li key={closure.id} className="flex items-start justify-between gap-6 py-4">
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium leading-6 text-white tabular-nums">{days}</p>
                      <p className="break-words text-sm leading-6 text-zinc-400 tabular-nums">
                        {hours}
                        {closure.reason && <span className="text-[#878791]">, {closure.reason}</span>}
                      </p>
                    </div>
                    <ReopenButton id={closure.id} label={`${days}, ${hours}`} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="-mt-px">
              <EmptyState title="No closed days">
                Add holidays, leave or hours when nobody can see customers. Your regular days off are already set.
              </EmptyState>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
