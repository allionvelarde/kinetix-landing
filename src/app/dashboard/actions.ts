'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { setAutomation, setHandoffResolved } from '@/lib/data';
import { adminAuth } from '@/lib/firebase/admin';
import { getSession, requireSession } from '@/lib/session';
import { SESSION_COOKIE } from '@/lib/session-cookie';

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
