export interface Change {
  at: string;
  by: string;
}

export interface Automation {
  running: boolean;
  autoReply: boolean;
  /** Whether the engine reports a working Messenger connection. */
  connected: boolean;
  systemChange: Change | null;
  autoReplyChange: Change | null;
  lastMessageAt: string | null;
}

export type AutomationSetting = 'system' | 'autoReply';

/**
 * Reads the two switches the way kinetix-engine must read them. Anything other
 * than an explicit "running" counts as stopped, so new clients start stopped.
 * Replies default to on, which has no effect until the system is started.
 */
export function readSwitches(data: Record<string, unknown> | undefined) {
  return {
    running: data?.system === 'running',
    autoReply: data?.autoReply === undefined || data.autoReply === true,
  };
}

export type AutomationSummary = { tone: 'active' | 'waiting' | 'off'; label: string; detail: string };

/** One line for the overview. The system switch outranks everything else. */
export function summarize({
  running,
  autoReply,
  connected,
}: Pick<Automation, 'running' | 'autoReply' | 'connected'>): AutomationSummary {
  if (!running) {
    return { tone: 'off', label: 'System stopped', detail: 'Customers get no automated replies, bookings or reminders.' };
  }
  if (!connected) {
    return { tone: 'waiting', label: 'Messenger not connected', detail: 'The system is started but can’t receive messages yet.' };
  }
  if (!autoReply) {
    return { tone: 'waiting', label: 'Automated replies off', detail: 'Your team answers new messages. Reminders still go out.' };
  }
  return { tone: 'active', label: 'System running', detail: 'New messages are answered automatically.' };
}
