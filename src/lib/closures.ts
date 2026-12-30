import { addDays, dayKey, isDay, zonedTime } from './time.ts';

/** Farthest ahead a closed time can start or end. */
const MAX_DAYS = 366;
const MAX_REASON = 200;

export interface ClosedTime {
  startsAt: Date;
  endsAt: Date;
  reason: string;
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Reads the closed time form. The error is shown to the client as is. */
export function parseClosedTime(
  form: { get(name: string): unknown },
  timeZone: string,
  now: Date,
): ClosedTime | { error: string } {
  const allDay = form.get('allDay') !== 'false';
  const first = form.get('day');
  if (!isDay(first)) return { error: 'Choose a date.' };
  const last = allDay ? form.get('lastDay') || first : first;
  if (!isDay(last)) return { error: 'Choose a valid last day.' };
  if (last < first) return { error: 'The last day is before the first day.' };

  const today = dayKey(now, timeZone);
  if (last > addDays(today, MAX_DAYS)) return { error: 'Choose dates within the next year.' };

  let startsAt = zonedTime(first, '00:00', timeZone);
  let endsAt = zonedTime(addDays(last, 1), '00:00', timeZone);
  if (!allDay) {
    const from = form.get('from');
    const to = form.get('to');
    if (typeof from !== 'string' || typeof to !== 'string' || !TIME.test(from) || !TIME.test(to)) {
      return { error: 'Choose a start and end time.' };
    }
    if (to <= from) return { error: 'The end time must be after the start time.' };
    startsAt = zonedTime(first, from, timeZone);
    endsAt = zonedTime(first, to, timeZone);
  }
  if (endsAt <= now) return { error: 'That time has already passed.' };

  const reason = form.get('reason');
  return {
    startsAt,
    endsAt,
    reason: typeof reason === 'string' ? reason.replace(/\s+/g, ' ').trim().slice(0, MAX_REASON) : '',
  };
}
