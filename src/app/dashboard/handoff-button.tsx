'use client';

import { useActionState } from 'react';
import { updateHandoff } from './actions';
import { quietButton } from './ui';

export function HandoffButton({
  id,
  customerName,
  resolve,
}: {
  id: string;
  customerName: string;
  resolve: boolean;
}) {
  const [state, action, pending] = useActionState(updateHandoff, {});
  const label = resolve ? 'Mark resolved' : 'Reopen';

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="resolved" value={String(resolve)} />
      <button type="submit" disabled={pending} aria-label={`${label}: ${customerName}`} className={quietButton}>
        {pending ? 'Saving…' : label}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}
