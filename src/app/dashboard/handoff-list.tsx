import { focusRing } from './ui';
import { HandoffButton } from './handoff-button';
import { formatAgo } from '@/lib/time';
import type { Handoff } from '@/lib/types';

export function HandoffList({ handoffs, now }: { handoffs: Handoff[]; now: Date }) {
  return (
    <ul className="divide-y divide-white/[0.07] border-y border-white/10">
      {handoffs.map((handoff) => {
        const at = handoff.resolvedAt ?? handoff.createdAt;
        return (
          <li key={handoff.id} className="py-5">
            <div className="flex items-baseline justify-between gap-4">
              <p className="min-w-0 break-words text-[15px] font-medium text-white">{handoff.customerName}</p>
              {at && (
                <time dateTime={at} className="shrink-0 text-sm text-[#878791] tabular-nums">
                  {handoff.resolvedAt ? 'Resolved ' : ''}
                  {handoff.resolvedAt ? formatAgo(new Date(at), now).toLowerCase() : formatAgo(new Date(at), now)}
                </time>
              )}
            </div>
            <p className={`mt-0.5 break-words text-sm leading-6 ${handoff.resolvedAt || handoff.repliedAt ? 'text-zinc-400' : 'text-amber-300'}`}>
              {handoff.reason}
            </p>
            {handoff.summary && (
              <p className="mt-1.5 max-w-[65ch] break-words text-sm leading-6 text-zinc-400">{handoff.summary}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <HandoffButton id={handoff.id} customerName={handoff.customerName} resolve={!handoff.resolvedAt} />
              {handoff.conversationUrl && (
                <a
                  href={handoff.conversationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`rounded text-sm text-blue-400 transition-colors hover:text-blue-300 ${focusRing}`}
                >
                  Open chat<span className="sr-only"> with {handoff.customerName} (new tab)</span>
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
