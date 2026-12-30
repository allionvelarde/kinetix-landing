'use client';

import { useActionState } from 'react';
import { reopenTime } from '../../actions';
import { quietButton } from '../../ui';

export function ReopenButton({ id, label }: { id: string; label: string }) {
  const [state, action, pending] = useActionState(reopenTime, {});
  return (
    <form action={action} className="flex shrink-0 flex-col items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className={quietButton}>
        {pending ? 'Reopening…' : 'Reopen'}
        <span className="sr-only"> {label}</span>
      </button>
      {state.error && (
        <p role="alert" className="max-w-[24ch] text-right text-sm text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}
