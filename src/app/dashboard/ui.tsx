import Image from 'next/image';
import type { ReactNode } from 'react';

export const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]';

export const quietButton = `inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-white/15 px-3 text-sm font-medium text-zinc-100 transition-colors hover:border-white/30 hover:bg-white/5 disabled:cursor-default disabled:opacity-50 ${focusRing}`;

export function BrandMark() {
  return (
    <span className="flex items-center gap-1.5">
      <Image src="/kinetix-logo.svg" alt="" width={26} height={26} priority />
      <span className="text-[17px] font-semibold tracking-tight text-white">kinetix</span>
    </span>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-y border-white/10 py-10">
      <p className="text-[15px] font-medium text-zinc-100">{title}</p>
      <p className="mt-1 max-w-[52ch] text-sm leading-6 text-zinc-400">{children}</p>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-10">
      <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-white tabular-nums">{title}</h1>
      {children && <p className="mt-2 text-[15px] text-zinc-400 tabular-nums">{children}</p>}
    </div>
  );
}

const TONES = { active: 'bg-emerald-400', waiting: 'bg-amber-300', off: 'bg-zinc-500' };

/** Decorative: always place it next to text that says the same thing. */
export function StatusDot({ tone }: { tone: keyof typeof TONES }) {
  return <span aria-hidden className={`size-2 shrink-0 self-center rounded-full ${TONES[tone]}`} />;
}

function Bar({ className }: { className: string }) {
  return <div className={`rounded bg-white/[0.07] motion-safe:animate-pulse ${className}`} />;
}

export function PageTitleSkeleton() {
  return (
    <div className="mb-10">
      <Bar className="h-8 w-64 max-w-full" />
      <Bar className="mt-2.5 h-5 w-80 max-w-full" />
    </div>
  );
}

/** Mirrors the row grid in Agenda so nothing shifts when data arrives. */
export function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      <Bar className="mb-4 h-5 w-24" />
      <div className="divide-y divide-white/[0.07] border-t border-white/10">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid grid-cols-[76px_1fr] gap-x-4 py-4">
            <Bar className="h-5 w-16" />
            <div>
              <Bar className="h-5 w-40" />
              <Bar className="mt-2 h-4 w-56 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
