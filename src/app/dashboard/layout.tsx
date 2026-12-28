import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { portalFont } from '@/lib/fonts';
import { getSession } from '@/lib/session';
import type { Session } from '@/lib/types';
import { signOut } from './actions';
import { AutoRefresh } from './auto-refresh';
import { Nav } from './nav';
import { BrandMark, focusRing } from './ui';

export const viewport: Viewport = { colorScheme: 'dark' };

export const metadata: Metadata = {
  title: { default: 'Overview | Kinetix client portal', template: '%s | Kinetix client portal' },
  robots: { index: false, follow: false },
};

async function Account() {
  let session: Session | null = null;
  try {
    session = await getSession();
  } catch {
    // The page reports the failure. The header should still offer sign-out.
  }
  if (!session) return null;
  return (
    <span title={session.email} className="min-w-0 truncate text-sm text-zinc-300">
      {session.tenantName}
    </span>
  );
}

/** Display only: each page and action verifies the session itself. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${portalFont.className} min-h-screen bg-[#05070d] text-zinc-100`}>
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-8">
          <div className="flex h-14 items-center justify-between gap-6">
            <Link href="/dashboard" aria-label="Kinetix overview" className={`shrink-0 rounded ${focusRing}`}>
              <BrandMark />
            </Link>
            <div className="flex min-w-0 items-center gap-5">
              <Suspense fallback={<span className="h-4 w-28 rounded bg-white/[0.07] motion-safe:animate-pulse" />}>
                <Account />
              </Suspense>
              <form action={signOut} className="shrink-0">
                <button
                  type="submit"
                  className={`cursor-pointer rounded text-sm text-zinc-400 transition-colors hover:text-white ${focusRing}`}
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>
          <Nav />
        </div>
      </header>
      <main className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 sm:py-12">{children}</main>
      <AutoRefresh />
    </div>
  );
}
