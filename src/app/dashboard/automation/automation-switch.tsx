'use client';

import { useActionState, useId, useRef } from 'react';
import type { AutomationSetting } from '@/lib/automation';
import { updateAutomation, type AutomationFormState } from '../actions';
import { focusRing, quietButton } from '../ui';

/**
 * Sends the position the person chose, not "flip it", so two open tabs can't
 * undo each other. With `confirm`, turning off asks first.
 */
export function AutomationSwitch({
  setting,
  on,
  turnOn,
  turnOff,
  confirm,
}: {
  setting: AutomationSetting;
  on: boolean;
  turnOn: string;
  turnOff: string;
  confirm?: { title: string; body: string; cancel: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, action, pending] = useActionState(async (previous: AutomationFormState, form: FormData) => {
    const result = await updateAutomation(previous, form);
    dialog.current?.close();
    return result;
  }, {});
  const label = on ? turnOff : turnOn;
  const asks = on && confirm;

  return (
    <form action={action} className="flex flex-col items-start gap-2 sm:items-end">
      <input type="hidden" name="setting" value={setting} />
      <input type="hidden" name="value" value={on ? 'off' : 'on'} />
      <button
        type={asks ? 'button' : 'submit'}
        // Not `disabled`: that would drop keyboard focus when the dialog closes.
        aria-disabled={pending}
        onClick={(event) => {
          if (pending) event.preventDefault();
          else if (asks) dialog.current?.showModal();
        }}
        className={`${quietButton} aria-disabled:cursor-default aria-disabled:opacity-50`}
      >
        {pending ? 'Saving…' : label}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-400">
          {state.error}
        </p>
      )}
      {confirm && (
        <dialog
          ref={dialog}
          aria-labelledby={titleId}
          className="m-auto w-[calc(100%-2.5rem)] max-w-[440px] rounded-lg border border-white/15 bg-[#0c101a] p-6 text-zinc-100 backdrop:bg-black/70"
        >
          <h2 id={titleId} className="text-lg font-semibold text-white">
            {confirm.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-300">{confirm.body}</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} className={quietButton}>
              {confirm.cancel}
            </button>
            <button
              type="submit"
              disabled={pending}
              className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-md bg-red-700 px-3 text-sm font-medium text-white transition-colors hover:bg-red-600 disabled:cursor-default disabled:opacity-50 ${focusRing}`}
            >
              {pending ? 'Saving…' : turnOff}
            </button>
          </div>
        </dialog>
      )}
    </form>
  );
}
