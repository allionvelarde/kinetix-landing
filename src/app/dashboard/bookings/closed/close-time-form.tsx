'use client';

import { useActionState, useState, type InputHTMLAttributes } from 'react';
import { formatDay, formatTime } from '@/lib/time';
import { closeTime, type ClosureFormState } from '../../actions';
import { focusRing, quietButton } from '../../ui';

const EMPTY = { day: '', lastDay: '', from: '', to: '', reason: '' };

function Field({ label, hint, ...input }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block min-w-0">
      <span className="text-sm font-medium text-zinc-100">{label}</span>
      {hint && <span className="text-sm text-[#878791]"> {hint}</span>}
      <input
        {...input}
        className={`mt-1.5 block h-10 w-full min-w-0 rounded-md border border-white/15 bg-white/[0.03] px-3 text-[15px] text-white ${focusRing}`}
      />
    </label>
  );
}

export function CloseTimeForm({ today, timeZone }: { today: string; timeZone: string }) {
  const [allDay, setAllDay] = useState(true);
  const [values, setValues] = useState(EMPTY);
  // A result belongs to the values that were sent. Changing any of them hides it.
  const [changed, setChanged] = useState(false);
  const [state, action, pending] = useActionState(async (previous: ClosureFormState, form: FormData) => {
    const result = await closeTime(previous, form);
    setChanged(false);
    if (result.saved) setValues(EMPTY);
    return result;
  }, {});
  const { error, bookings, saved } = changed ? ({} as ClosureFormState) : state;

  const field = (name: keyof typeof EMPTY) => ({
    name,
    value: values[name],
    onChange: (event: { target: { value: string } }) => {
      setValues({ ...values, [name]: event.target.value });
      setChanged(true);
    },
  });

  return (
    <form action={action} className="space-y-5">
      <fieldset className="flex gap-6">
        <legend className="sr-only">How long</legend>
        {[
          { value: true, label: 'Whole day' },
          { value: false, label: 'Some hours' },
        ].map((option) => (
          <label key={option.label} className="flex cursor-pointer items-center gap-2 text-sm text-zinc-100">
            <input
              type="radio"
              name="allDay"
              value={String(option.value)}
              checked={allDay === option.value}
              onChange={() => {
                setAllDay(option.value);
                setChanged(true);
              }}
              className="size-4 accent-blue-500"
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      {allDay ? (
        <div className="grid grid-cols-2 gap-4">
          <Field label="First day" type="date" min={today} required {...field('day')} />
          <Field label="Last day" hint="(optional)" type="date" min={values.day || today} {...field('lastDay')} />
        </div>
      ) : (
        <>
          <Field label="Date" type="date" min={today} required {...field('day')} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="From" type="time" required {...field('from')} />
            <Field label="To" type="time" required {...field('to')} />
          </div>
        </>
      )}
      <Field label="Reason" hint="(optional, only your team sees it)" type="text" maxLength={200} {...field('reason')} />

      <div role="status" className="empty:hidden">
        {error && <p className="text-sm text-red-400">{error}</p>}
        {saved && <p className="text-sm text-emerald-400">Closed. Customers can no longer book this time.</p>}
        {bookings && (
          <div className="rounded-md border border-amber-300/40 p-4">
            <p className="text-sm font-medium text-amber-200">
              {bookings.length === 1 ? 'You have 1 booking then' : `You have ${bookings.length} bookings then`}
            </p>
            <p className="mt-1 text-sm leading-6 text-zinc-300">
              Closing won’t cancel {bookings.length === 1 ? 'it' : 'them'}. Contact each customer yourself.
            </p>
            <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto">
              {bookings.map((booking) => {
                const date = new Date(booking.startsAt);
                return (
                  <li key={booking.id} className="text-sm leading-6">
                    <input type="hidden" name="seen" value={booking.id} />
                    <span className="block break-words font-medium text-white">{booking.customerName}</span>
                    <span className="block text-zinc-400 tabular-nums">
                      {formatDay(date, timeZone, date)}, {formatTime(date, timeZone)}
                    </span>
                    {booking.phone && (
                      <a href={`tel:${booking.phone}`} className={`rounded-sm text-zinc-300 underline underline-offset-4 ${focusRing}`}>
                        {booking.phone}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <button type="submit" disabled={pending} className={quietButton}>
        {pending ? 'Saving…' : bookings ? 'Close anyway' : 'Close this time'}
      </button>
    </form>
  );
}
