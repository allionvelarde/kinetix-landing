export type BookingSource = 'messenger' | 'web' | 'manual';
export type BookingStatus = 'confirmed' | 'cancelled';
export type ReminderStatus = 'scheduled' | 'sent' | 'failed';

/** Dates are ISO strings so these can be passed to Client Components. */
export interface Booking {
  id: string;
  customerName: string;
  service: string;
  phone: string;
  startsAt: string;
  source: BookingSource | null;
  status: BookingStatus;
  reminderStatus: ReminderStatus | null;
}

/** A time the client is closed. Customers can't book it. */
export interface Closure {
  id: string;
  startsAt: string;
  endsAt: string;
  reason: string;
}

export interface Handoff {
  id: string;
  customerName: string;
  reason: string;
  summary: string;
  createdAt: string | null;
  resolvedAt: string | null;
  /** When the team last replied in Messenger. Null while the customer is still waiting. */
  repliedAt: string | null;
  conversationUrl: string | null;
}

export interface Session {
  uid: string;
  email: string;
  tenantId: string;
  tenantName: string;
  timeZone: string;
}
