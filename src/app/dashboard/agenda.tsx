import { Fragment } from 'react';
import { dayKey, formatDay, formatTime, relativeDay } from '@/lib/time';
import type { Booking } from '@/lib/types';
import { focusRing } from './ui';

const SOURCE = { messenger: 'Messenger', web: 'Website', manual: 'Added by staff' };
const REMINDER = { scheduled: 'Reminder scheduled', sent: 'Reminder sent', failed: 'Reminder failed' };

function NowLine({ now, timeZone }: { now: Date; timeZone: string }) {
  return (
    <li className="grid grid-cols-[76px_1fr] items-center gap-x-4 py-1 sm:grid-cols-[88px_1fr]">
      <span className="text-[13px] font-medium text-blue-400 tabular-nums">
        <span className="sr-only">Current time: </span>
        {formatTime(now, timeZone)}
      </span>
      <span aria-hidden className="h-px bg-blue-500" />
    </li>
  );
}

function Row({ booking, timeZone, past }: { booking: Booking; timeZone: string; past: boolean }) {
  const cancelled = booking.status === 'cancelled';
  const failed = booking.reminderStatus === 'failed' && !cancelled;
  const status = cancelled ? 'Cancelled' : booking.reminderStatus && REMINDER[booking.reminderStatus];

  return (
    <li className="grid grid-cols-[76px_1fr] gap-x-4 py-4 sm:grid-cols-[88px_1fr_auto]">
      <time
        dateTime={booking.startsAt}
        className={`text-[15px] leading-6 tabular-nums ${past || cancelled ? 'text-[#878791]' : 'text-zinc-100'}`}
      >
        {formatTime(new Date(booking.startsAt), timeZone)}
      </time>
      <div className="min-w-0">
        <p
          className={`break-words text-[15px] font-medium leading-6 ${
            cancelled ? 'text-[#878791] line-through' : past ? 'text-zinc-400' : 'text-white'
          }`}
        >
          {booking.customerName}
        </p>
        <p className="break-words text-sm leading-6 text-zinc-400">
          {booking.service}
          {booking.source && <span className="text-[#878791]">, {SOURCE[booking.source]}</span>}
        </p>
        {booking.phone && (
          <a
            href={`tel:${booking.phone}`}
            className={`rounded-sm text-sm leading-6 text-zinc-400 tabular-nums underline decoration-white/20 underline-offset-4 hover:text-zinc-100 ${focusRing}`}
          >
            {booking.phone}
          </a>
        )}
      </div>
      {status && (
        <p
          className={`col-start-2 text-sm leading-6 sm:col-start-3 sm:text-right ${failed ? 'text-red-400' : 'text-zinc-400'}`}
        >
          {status}
        </p>
      )}
    </li>
  );
}

export function Agenda({
  bookings,
  timeZone,
  now,
  showNow = false,
}: {
  bookings: Booking[];
  timeZone: string;
  now: Date;
  showNow?: boolean;
}) {
  const days = new Map<string, Booking[]>();
  for (const booking of bookings) {
    const key = dayKey(new Date(booking.startsAt), timeZone);
    days.set(key, [...(days.get(key) ?? []), booking]);
  }
  const today = dayKey(now, timeZone);
  const nowIso = now.toISOString();

  return (
    <div className="space-y-10">
      {[...days].map(([key, items]) => {
        const date = new Date(items[0].startsAt);
        const relative = relativeDay(date, timeZone, now);
        const marker = showNow && key === today;
        const nextUp = items.findIndex((b) => b.startsAt >= nowIso);

        return (
          <section key={key}>
            <h2 className="flex items-baseline gap-2.5 border-b border-white/10 pb-3 text-[15px] font-semibold text-white">
              {relative ?? formatDay(date, timeZone, now)}
              {relative && key !== today && (
                <span className="text-sm font-normal text-[#878791] tabular-nums">{formatDay(date, timeZone, now)}</span>
              )}
            </h2>
            <ul className="divide-y divide-white/[0.07]">
              {items.map((booking, i) => (
                <Fragment key={booking.id}>
                  {marker && i === nextUp && <NowLine now={now} timeZone={timeZone} />}
                  <Row booking={booking} timeZone={timeZone} past={booking.startsAt < nowIso} />
                </Fragment>
              ))}
              {marker && nextUp === -1 && <NowLine now={now} timeZone={timeZone} />}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
