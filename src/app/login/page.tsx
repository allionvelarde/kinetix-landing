import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandMark, focusRing } from '@/app/dashboard/ui';
import { portalFont } from '@/lib/fonts';
import { getSession } from '@/lib/session';
import { LoginForm } from './login-form';

export const viewport: Viewport = { colorScheme: 'dark' };

export const metadata: Metadata = {
  title: 'Sign in | Kinetix client portal',
  description: 'Sign in to the Kinetix client portal.',
  robots: { index: false, follow: false },
};

/** Only paths inside the portal, so a crafted link can't send people elsewhere. */
function safeNext(value: unknown): string {
  return typeof value === 'string' && /^\/dashboard(?:[/?]|$)/.test(value) ? value : '/dashboard';
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);

  let signedIn = false;
  try {
    signedIn = (await getSession()) !== null;
  } catch (error) {
    // Still show the form: signing in reports the outage in plain words.
    console.error('Could not check the session on /login:', error);
  }
  if (signedIn) redirect(next);

  return (
    <div className={`${portalFont.className} flex min-h-screen flex-col bg-[#05070d] px-5 text-zinc-100`}>
      <header className="mx-auto flex h-16 w-full max-w-[1120px] items-center">
        <Link href="/" aria-label="Kinetix home" className={`rounded ${focusRing}`}>
          <BrandMark />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[360px] flex-1 flex-col justify-center pb-28 pt-10">
        <LoginForm next={next} expired={params.reason === 'expired'} />
      </main>
    </div>
  );
}
