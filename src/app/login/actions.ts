'use server';

import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase/admin';
import { authErrorCode, findMembership } from '@/lib/session';
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from '@/lib/session-cookie';

export type SignInResult = { ok: true } | { ok: false; reason: 'rejected' | 'not-linked' | 'unavailable' };

const RECENT_SIGN_IN_SECONDS = 5 * 60;

/** Trades a fresh Firebase ID token for an HttpOnly session cookie. */
export async function createSession(idToken: string): Promise<SignInResult> {
  if (typeof idToken !== 'string' || !idToken) return { ok: false, reason: 'rejected' };

  try {
    const claims = await adminAuth().verifyIdToken(idToken, true);
    if (Date.now() / 1000 - claims.auth_time > RECENT_SIGN_IN_SECONDS) {
      return { ok: false, reason: 'rejected' };
    }
    if (!(await findMembership(claims.uid))) return { ok: false, reason: 'not-linked' };

    const cookie = await adminAuth().createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });
    (await cookies()).set(SESSION_COOKIE, cookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return { ok: true };
  } catch (error) {
    const code = authErrorCode(error);
    if (/^auth\/(argument-error|invalid-id-token|id-token-|user-)/.test(code)) {
      return { ok: false, reason: 'rejected' };
    }
    console.error('Could not create a session:', error);
    return { ok: false, reason: 'unavailable' };
  }
}
