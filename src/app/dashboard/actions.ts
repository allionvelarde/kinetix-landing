'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { parseClosedTime } from '@/lib/closures';
import { addClosure, removeClosure, setAutomation, setHandoffResolved } from '@/lib/data';
import { adminAuth } from '@/lib/firebase/admin';
import { getSession, requireSession } from '@/lib/session';
import { SESSION_COOKIE } from '@/lib/session-cookie';
import type { Booking } from '@/lib/types';

export interface HandoffFormState {
  error?: string;
}

export async function updateHandoff(_: HandoffFormState, form: FormData): Promise<HandoffFormState> {
  await requireSession();
  const id = form.get('id');
  const resolved = form.get('resolved') === 'true';

  try {
    if (typeof id !== 'string' || !(await setHandoffResolved(id, resolved))) {
      return { error: 'This conversation no longer exists. Refresh the page.' };
    }
  } catch (error) {
    console.error('Could not update handoff:', error);
    return { error: 'Not saved. Check your connection and try again.' };
  }

  revalidatePath('/dashboard', 'layout');
  return {};
}

export interface AutomationFormState {
  error?: string;
}

export async function updateAutomation(_: AutomationFormState, form: FormData): Promise<AutomationFormState> {
  await requireSession();
  const setting = form.get('setting');
  const value = form.get('value');
  if ((setting !== 'system' && setting !== 'autoReply') || (value !== 'on' && value !== 'off')) {
    return { error: 'Not saved. Refresh the page and try again.' };
  }

  try {
    await setAutomation(setting, value === 'on');
  } catch (error) {
    console.error('Could not update automation:', error);
    return { error: 'Not saved. Check your connection and try again.' };
  }

  revalidatePath('/dashboard', 'layout');
  return {};
}

export interface ClosureFormState {
  error?: string;
  /** Bookings inside the closed time. Nothing is saved until the client has seen them. */
  bookings?: Booking[];
  saved?: boolean;
}

export async function closeTime(_: ClosureFormState, form: FormData): Promise<ClosureFormState> {
  const { timeZone } = await requireSession();
  const time = parseClosedTime(form, timeZone, new Date());
  if ('error' in time) return time;

  try {
    const result = await addClosure(time, form.getAll('seen').map(String));
    if (!result.saved) return { bookings: result.bookings };
  } catch (error) {
    console.error('Could not save closed time:', error);
    return { error: 'Not saved. Check your connection and try again.' };
  }

  revalidatePath('/dashboard', 'layout');
  return { saved: true };
}

export async function reopenTime(_: ClosureFormState, form: FormData): Promise<ClosureFormState> {
  await requireSession();
  try {
    await removeClosure(String(form.get('id')));
  } catch (error) {
    console.error('Could not remove closed time:', error);
    return { error: 'Not removed. Check your connection and try again.' };
  }
  revalidatePath('/dashboard', 'layout');
  return {};
}

/** Ends the session everywhere, so a copied cookie stops working too. */
export async function signOut() {
  try {
    const session = await getSession();
    if (session) await adminAuth().revokeRefreshTokens(session.uid);
  } catch (error) {
    console.error('Could not revoke sessions on sign-out:', error);
  }
  (await cookies()).delete(SESSION_COOKIE);
  redirect('/login');
}
