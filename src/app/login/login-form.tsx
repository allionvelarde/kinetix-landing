'use client';

import { useRef, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FirebaseError } from 'firebase/app';
import { sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { focusRing } from '@/app/dashboard/ui';
import { getClientAuth } from '@/lib/firebase/client';
import { createSession } from './actions';

const UNAVAILABLE = 'Sign-in is unavailable right now. Try again in a few minutes.';
const WRONG = 'That email and password don’t match. Check both, or reset your password.';
const NOT_LINKED =
  'This login isn’t connected to a client account yet. Email kinetix.automations.ph@gmail.com to get access.';

function messageFor(error: unknown): string {
  switch (error instanceof FirebaseError ? error.code : '') {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return WRONG;
    case 'auth/user-disabled':
      return 'This login has been turned off. Email kinetix.automations.ph@gmail.com for help.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes, or reset your password.';
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again.';
    default:
      console.error('Sign-in failed:', error);
      return UNAVAILABLE;
  }
}

const inputClass = `h-11 w-full rounded-md border bg-white/[0.03] px-3 text-base text-white transition-colors hover:border-white/25 sm:text-[15px] ${focusRing}`;

function Field({
  id,
  label,
  type,
  autoComplete,
  error,
}: {
  id: string;
  label: string;
  type: string;
  autoComplete: string;
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-zinc-200">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} ${error ? 'border-red-400' : 'border-white/15'}`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function LoginForm({ next, expired }: { next: string; expired: boolean }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [mode, setMode] = useState<'sign-in' | 'reset'>('sign-in');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const resetting = mode === 'reset';

  function switchMode(to: typeof mode) {
    setMode(to);
    setErrors({});
    setResetSentTo(null);
  }

  async function signIn(email: string, password: string) {
    const auth = getClientAuth();
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      const result = await createSession(await user.getIdToken());
      if (result.ok) {
        router.replace(next);
        return;
      }
      setErrors({
        form: { rejected: WRONG, 'not-linked': NOT_LINKED, unavailable: UNAVAILABLE }[result.reason],
      });
    } catch (error) {
      setErrors({ form: messageFor(error) });
    } finally {
      // The cookie is the session. Don't leave a second one in memory.
      await signOut(auth).catch(() => {});
    }
  }

  async function requestReset(email: string) {
    try {
      await sendPasswordResetEmail(getClientAuth(), email);
    } catch (error) {
      // Never reveal whether an address has a login.
      if (!(error instanceof FirebaseError && error.code === 'auth/user-not-found')) {
        setErrors({ form: messageFor(error) });
        return;
      }
    }
    setResetSentTo(email);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');

    const found: typeof errors = {};
    if (!email) found.email = 'Enter your email address.';
    else if (!/^\S+@\S+\.\S+$/.test(email)) found.email = 'Enter a full email address, like name@business.com.';
    if (!resetting && !password) found.password = 'Enter your password.';

    setErrors(found);
    if (found.email || found.password) {
      formRef.current?.querySelector<HTMLInputElement>(found.email ? '#email' : '#password')?.focus();
      return;
    }
    startTransition(() => (resetting ? requestReset(email) : signIn(email, password)));
  }

  if (resetSentTo) {
    return (
      <div role="status">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Check your email</h1>
        <p className="mt-3 break-words text-[15px] leading-6 text-zinc-400">
          If {resetSentTo} has a login, a link to set a new password is on its way.
        </p>
        <button
          type="button"
          onClick={() => switchMode('sign-in')}
          className={`mt-6 cursor-pointer rounded text-sm text-blue-400 transition-colors hover:text-blue-300 ${focusRing}`}
        >
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-white">
        {resetting ? 'Reset your password' : 'Sign in to your client portal'}
      </h1>
      {resetting && (
        <p className="mt-3 text-[15px] leading-6 text-zinc-400">We’ll email you a link to set a new one.</p>
      )}
      {expired && !resetting && !errors.form && (
        <p className="mt-3 text-[15px] leading-6 text-zinc-400">Your session ended. Sign in again to continue.</p>
      )}

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <Field id="email" label="Email" type="email" autoComplete="username" error={errors.email} />
        {!resetting && (
          <Field
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password}
          />
        )}
        {errors.form && (
          <p role="alert" className="text-sm leading-6 text-red-400">
            {errors.form}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className={`h-11 w-full cursor-pointer rounded-md bg-blue-600 text-[15px] font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-default disabled:opacity-60 ${focusRing}`}
        >
          {resetting ? (pending ? 'Sending…' : 'Email me a link') : pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => switchMode(resetting ? 'sign-in' : 'reset')}
        className={`mt-6 cursor-pointer self-start rounded text-sm text-zinc-400 transition-colors hover:text-white ${focusRing}`}
      >
        {resetting ? 'Back to sign in' : 'Forgot your password?'}
      </button>
    </>
  );
}
