import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { SESSION_COOKIE } from '@/lib/session-cookie';
import { safeTimeZone } from '@/lib/time';
import type { Session } from '@/lib/types';

/** Errors that mean "this cookie is no good", as opposed to an outage. */
const REJECTED = new Set([
  'auth/argument-error',
  'auth/session-cookie-expired',
  'auth/session-cookie-revoked',
  'auth/user-disabled',
  'auth/user-not-found',
]);

export function authErrorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
}

/**
 * Finds the client account a login belongs to. Returns null for logins that
 * were never linked, which includes anyone who registers through Firebase's
 * public API instead of being invited.
 */
export async function findMembership(
  uid: string,
): Promise<Pick<Session, 'tenantId' | 'tenantName' | 'timeZone'> | null> {
  const user = (await adminDb().collection('users').doc(uid).get()).data();
  const tenantId = user?.tenantId;
  if (typeof tenantId !== 'string' || !tenantId || tenantId.includes('/') || user?.active === false) {
    return null;
  }

  const tenant = await adminDb().collection('tenants').doc(tenantId).get();
  if (!tenant.exists) return null;

  const name = tenant.get('name');
  return {
    tenantId,
    tenantName: typeof name === 'string' && name ? name : 'Your business',
    timeZone: safeTimeZone(tenant.get('timeZone')),
  };
}

/** Verified session for this request, or null. Deduplicated per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;

  let claims;
  try {
    // `true` also rejects disabled users and signed-out sessions.
    claims = await adminAuth().verifySessionCookie(cookie, true);
  } catch (error) {
    if (REJECTED.has(authErrorCode(error))) return null;
    throw error;
  }

  const membership = await findMembership(claims.uid);
  return membership && { uid: claims.uid, email: claims.email ?? '', ...membership };
});

/** Use in every protected page and action. A layout check alone is not enough. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect('/login?reason=expired');
  return session;
}
