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

  return (
    <div className="max-w-[760px]">
      <PageTitle title="Handoffs">Conversations that need a person, longest wait first.</PageTitle>

      {open.length > 0 ? (
        <HandoffList handoffs={open} now={now} />
      ) : (
        <EmptyState title="No one is waiting">
          When a customer asks for something automation can’t answer, the conversation shows up here.
        </EmptyState>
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
