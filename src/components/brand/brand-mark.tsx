import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  className?: string;
  /** Logo glyph only. */
  iconOnly?: boolean;
}

/** The Aureon wordmark. The only place the logo is drawn. */
export function BrandMark({ className, iconOnly = false }: BrandMarkProps): React.JSX.Element {
  return (
    <Link
      href="/"
      aria-label="Marketplace Homepage"
      className={cn('group flex shrink-0 select-none items-center gap-2.5 rounded-lg p-1', className)}
    >
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-xl bg-(image:--gradient-gold) text-lg font-black text-neutral-950 shadow-lg shadow-amber-500/25 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
      >
        ▲
      </span>
      {!iconOnly && (
        <span className="flex flex-col text-start leading-none">
          <span className="font-serif text-xl font-bold tracking-tight text-fg-primary">Aureon</span>
          <span className="mt-0.5 text-[9px] font-extrabold tracking-[0.22em] text-primary">
            MARKETPLACE
          </span>
        </span>
      )}
    </Link>
  );
}
