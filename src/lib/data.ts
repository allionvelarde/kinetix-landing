import 'server-only';
import { FieldValue, Timestamp, type DocumentData, type DocumentSnapshot } from 'firebase-admin/firestore';
import { isAiPaused, readSwitches, type Automation, type AutomationSetting, type Change } from '@/lib/automation';
import { adminDb } from '@/lib/firebase/admin';
import { requireSession } from '@/lib/session';
import { startOfDay } from '@/lib/time';
import type { Booking, Handoff } from '@/lib/types';

/**
 * Every read and write below starts from tenantRef(), whose id comes from the
 * verified session. No function here accepts a tenant id from its caller.
 */
async function tenantRef() {
  const { tenantId } = await requireSession();
  return adminDb().collection('tenants').doc(tenantId);
}

const PAGE_SIZE = 50;
const OPEN_HANDOFF_LIMIT = 200;
const DOC_ID = /^[\w-]{1,128}$/;

const text = (value: unknown, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;
const iso = (value: unknown) => (value instanceof Timestamp ? value.toDate().toISOString() : null);
const oneOf = <T extends string>(value: unknown, allowed: readonly T[]) =>
  allowed.find((option) => option === value) ?? null;

function httpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  return new URL(value).protocol === 'https:' ? value : null;
}

function toBooking(doc: DocumentSnapshot<DocumentData>): Booking {
  const d = doc.data() ?? {};
  return {
    id: doc.id,
    customerName: text(d.customerName, 'Unnamed customer'),
    service: text(d.service, 'No service given'),
    startsAt: iso(d.startsAt) ?? new Date(0).toISOString(),
    source: oneOf(d.source, ['messenger', 'web', 'manual']),
    status: d.status === 'cancelled' ? 'cancelled' : 'confirmed',
    reminderStatus: oneOf(d.reminderStatus, ['scheduled', 'sent', 'failed']),
  };
}

function toHandoff(doc: DocumentSnapshot<DocumentData>): Handoff {
  const d = doc.data() ?? {};
  return {
    id: doc.id,
    customerName: text(d.customerName, 'Unnamed customer'),
    reason: text(d.reason, 'Needs a reply'),
    summary: text(d.summary),
    createdAt: iso(d.createdAt),
    resolvedAt: iso(d.resolvedAt),
    conversationUrl: httpsUrl(d.conversationUrl),
  };
}

/** Bookings from the start of today through the next six days. */
export async function getWeekAgenda(now: Date): Promise<Booking[]> {
  const { timeZone } = await requireSession();
  const snapshot = await (await tenantRef())
    .collection('bookings')
    .where('startsAt', '>=', startOfDay(now, timeZone))
    .where('startsAt', '<', startOfDay(now, timeZone, 7))
    .orderBy('startsAt')
    .limit(PAGE_SIZE)
    .get();
  return snapshot.docs.map(toBooking);
}

export async function getBookings(
  view: 'upcoming' | 'past',
  now: Date,
  after?: string,
): Promise<{ bookings: Booking[]; nextCursor: string | null }> {
  const { timeZone } = await requireSession();
  const bookings = (await tenantRef()).collection('bookings');
  const today = startOfDay(now, timeZone);

  let query =
    view === 'upcoming'
      ? bookings.where('startsAt', '>=', today).orderBy('startsAt')
      : bookings.where('startsAt', '<', today).orderBy('startsAt', 'desc');

  // The cursor is looked up inside this client's own collection.
  if (after && DOC_ID.test(after)) {
    const cursor = await bookings.doc(after).get();
    if (cursor.exists) query = query.startAfter(cursor);
  }

  const { docs } = await query.limit(PAGE_SIZE + 1).get();
  const page = docs.slice(0, PAGE_SIZE);
  return {
    bookings: page.map(toBooking),
    nextCursor: docs.length > PAGE_SIZE ? page[page.length - 1].id : null,
  };
}

/** Oldest first: whoever has waited longest is on top. */
export async function getOpenHandoffs(): Promise<Handoff[]> {
  // Sorted here rather than in the query, which would need a composite index.
  const snapshot = await (await tenantRef())
    .collection('handoffs')
    .where('status', '==', 'open')
    .limit(OPEN_HANDOFF_LIMIT)
    .get();
  return snapshot.docs
    .map(toHandoff)
    .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
}

export async function getResolvedHandoffs(): Promise<Handoff[]> {
  // Reopening clears resolvedAt, so only resolved handoffs have this field.
  const snapshot = await (await tenantRef())
    .collection('handoffs')
    .orderBy('resolvedAt', 'desc')
    .limit(20)
    .get();
  return snapshot.docs.map(toHandoff);
}

/** Returns false when this client has no handoff with that id. */
export async function setHandoffResolved(id: string, resolved: boolean): Promise<boolean> {
  const { uid } = await requireSession();
  if (!DOC_ID.test(id)) return false;
  const ref = (await tenantRef()).collection('handoffs').doc(id);

  return adminDb().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) return false;
    if ((doc.get('status') === 'resolved') === resolved) return true;
    tx.update(ref, {
      status: resolved ? 'resolved' : 'open',
      resolvedAt: resolved ? FieldValue.serverTimestamp() : FieldValue.delete(),
      resolvedBy: resolved ? uid : FieldValue.delete(),
    });
    return true;
  });
}

function toChange(at: unknown, by: unknown): Change | null {
  const time = iso(at);
  return time ? { at: time, by: text(by, 'someone on your team') } : null;
}

export async function getAutomation(): Promise<Automation> {
  const settings = (await tenantRef()).collection('settings');
  const [automation, status] = await adminDb().getAll(settings.doc('automation'), settings.doc('status'));
  const a = automation.data();
  const s = status.data();
  return {
    ...readSwitches(a),
    connected: s?.connected === true,
    aiPaused: isAiPaused(s?.aiPausedOn, new Date()),
    systemChange: toChange(a?.systemChangedAt, a?.systemChangedBy),
    autoReplyChange: toChange(a?.autoReplyChangedAt, a?.autoReplyChangedBy),
    lastMessageAt: iso(s?.lastMessageAt),
  };
}

/**
 * Setting a switch to the position it is already in changes nothing. The engine
 * uses the change time to ignore messages that arrived while it was off, so a
 * second click or a stale tab must not move it.
 */
export async function setAutomation(setting: AutomationSetting, on: boolean): Promise<void> {
  const { uid, email } = await requireSession();
  const ref = (await tenantRef()).collection('settings').doc('automation');

  await adminDb().runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data();
    const value = setting === 'system' ? (on ? 'running' : 'stopped') : on;
    if (data?.[setting] === value) return;
    tx.set(
      ref,
      {
        [setting]: value,
        [`${setting}ChangedAt`]: FieldValue.serverTimestamp(),
        [`${setting}ChangedBy`]: email || uid,
      },
      { merge: true },
    );
  });
}
