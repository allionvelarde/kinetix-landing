import type { Metadata } from 'next';
import { getOpenHandoffs, getResolvedHandoffs } from '@/lib/data';
import { requireSession } from '@/lib/session';
import { HandoffList } from '../handoff-list';
import { EmptyState, PageTitle } from '../ui';

export const metadata: Metadata = { title: 'Handoffs' };

export default async function HandoffsPage() {
  await requireSession();
  const now = new Date();
  const [open, resolved] = await Promise.all([getOpenHandoffs(), getResolvedHandoffs()]);
  const waiting = open.filter((handoff) => !handoff.repliedAt);
  const replied = open.filter((handoff) => handoff.repliedAt);

  return (
    <div className="max-w-[760px]">
      <PageTitle title="Handoffs">
        Automated replies are paused for these customers. Mark a conversation resolved to turn them back on.
      </PageTitle>

      {waiting.length > 0 ? (
        <HandoffList handoffs={waiting} now={now} />
      ) : (
        <EmptyState title="No one is waiting">
          When a customer asks for something automation can’t answer, the conversation shows up here.
        </EmptyState>
      )}

      {replied.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-3 text-[15px] font-semibold text-white">Your team has replied</h2>
          <HandoffList handoffs={replied} now={now} />
        </section>
      )}

      {resolved.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-3 text-[15px] font-semibold text-white">Recently resolved</h2>
          <HandoffList handoffs={resolved} now={now} />
        </section>
      )}
    </div>
  );
}
