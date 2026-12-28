'use client';

import { useEffect } from 'react';
import { quietButton } from './ui';

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="border-y border-white/10 py-10">
      <h1 className="text-[15px] font-medium text-zinc-100">Your data didn’t load</h1>
      <p className="mt-1 max-w-[52ch] text-sm leading-6 text-zinc-400">
        Nothing was lost. Try again, and if it keeps happening, email{' '}
        <a href="mailto:kinetix.automations.ph@gmail.com" className="text-blue-400 hover:text-blue-300">
          kinetix.automations.ph@gmail.com
        </a>
        .
      </p>
      <button type="button" onClick={() => retry()} className={`mt-5 ${quietButton}`}>
        Try again
      </button>
    </div>
  );
}
