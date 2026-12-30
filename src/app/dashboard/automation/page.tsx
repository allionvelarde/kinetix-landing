import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import type { Change } from '@/lib/automation';
import { getAutomation } from '@/lib/data';
import { requireSession } from '@/lib/session';
import { formatAgo } from '@/lib/time';
import { PageTitle, StatusDot } from '../ui';
import { AutomationSwitch } from './automation-switch';

export const metadata: Metadata = { title: 'Automation' };

function Row({
  title,
  tone,
  state,
  note,
  children,
  action,
}: {
  title: string;
  tone: 'active' | 'waiting' | 'off';
  state: string;
  note?: string | null;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="grid gap-x-10 gap-y-4 py-6 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 className="text-[15px] font-semibold text-white">{title}</h2>
          <p className="flex items-baseline gap-2 text-sm text-zinc-100">
            <StatusDot tone={tone} />
            {state}
          </p>
        </div>
        <p className="mt-1.5 max-w-[60ch] text-sm leading-6 text-zinc-400">{children}</p>
        {note && <p className="mt-1.5 break-words text-sm leading-6 text-[#878791]">{note}</p>}
      </div>
      {action}
    </section>
  );
}

const changed = (change: Change | null, now: Date) =>
  change && `Last changed by ${change.by}, ${formatAgo(new Date(change.at), now).toLowerCase()}`;

export default async function AutomationPage() {
  await requireSession();
  const now = new Date();
  const { running, autoReply, connected, systemChange, autoReplyChange, lastMessageAt } = await getAutomation();

  return (
    <div className="max-w-[760px]">
      <PageTitle title="Automation">Choose what runs without your team.</PageTitle>

      <div className="divide-y divide-white/[0.07] border-y border-white/10">
        <Row
          title="System"
          tone={running ? 'active' : 'off'}
          state={running ? 'Running' : 'Stopped'}
          note={changed(systemChange, now)}
          action={
            <AutomationSwitch
              setting="system"
              on={running}
              turnOn="Start system"
              turnOff="Stop system"
              confirm={{
                title: 'Stop the system?',
                body: 'Customers will get no automated replies, bookings or reminders until you start it again. New messages will appear only in your Messenger inbox. Existing bookings stay as they are.',
                cancel: 'Keep running',
              }}
            />
          }
        >
          {running
            ? 'Stopping it turns off replies, bookings and reminders.'
            : 'No replies, bookings or reminders are sent. After you start it, only new messages are answered.'}
        </Row>

        <Row
          title="Automated replies"
          tone={!autoReply ? 'off' : running && connected ? 'active' : 'waiting'}
          state={!autoReply ? 'Off' : !running ? 'On, waiting for the system to start' : connected ? 'On' : 'On, waiting for Messenger'}
          note={changed(autoReplyChange, now)}
          action={
            <AutomationSwitch setting="autoReply" on={autoReply} turnOn="Turn on replies" turnOff="Turn off replies" />
          }
        >
          {autoReply
            ? 'Turn this off when your team wants to answer customers directly. Reminders still go out.'
            : 'Your team answers new messages. While the system is running, reminders still go out.'}
        </Row>

        <Row
          title="Messenger"
          tone={connected ? 'active' : 'waiting'}
          state={connected ? 'Connected' : 'Not connected'}
          note={lastMessageAt && `Last message received ${formatAgo(new Date(lastMessageAt), now).toLowerCase()}`}
        >
          {connected
            ? 'Messages to your Facebook Page reach the system.'
            : 'Kinetix connects your Facebook Page for you. Until then, no messages are answered, even while the system is running.'}
        </Row>
      </div>
    </div>
  );
}
