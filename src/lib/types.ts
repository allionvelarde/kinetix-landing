export type BookingSource = 'messenger' | 'web' | 'manual';
export type BookingStatus = 'confirmed' | 'cancelled';
export type ReminderStatus = 'scheduled' | 'sent' | 'failed';

/** Dates are ISO strings so these can be passed to Client Components. */
export interface Booking {
  id: string;
  customerName: string;
  service: string;
  startsAt: string;
  source: BookingSource | null;
  status: BookingStatus;
  reminderStatus: ReminderStatus | null;
}

export interface Handoff {
  id: string;
  customerName: string;
  reason: string;
  summary: string;
  createdAt: string | null;
  resolvedAt: string | null;
  conversationUrl: string | null;
}

export interface Session {
  uid: string;
  email: string;
  tenantId: string;
  tenantName: string;
  timeZone: string;
}
