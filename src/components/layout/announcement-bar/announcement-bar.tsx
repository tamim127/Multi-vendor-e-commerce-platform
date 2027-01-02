'use client';

import * as React from 'react';
import Link from 'next/link';
import { X, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/container/container';

export interface AnnouncementBarProps extends React.HTMLAttributes<HTMLDivElement> {
  message?: string;
  badge?: string;
  actionText?: string;
  actionHref?: string;
  dismissible?: boolean;
  onDismiss?: () => void;
}

const STORAGE_KEY = 'aureon_announcement_dismissed';

/** Sitewide notice. A dismissal is remembered for the browser session. */
export function AnnouncementBar({
  message = 'Returns are accepted within 30 days of delivery.',
  badge = 'Good to know',
  actionText = 'Returns policy',
  actionHref = '/returns',
  dismissible = true,
  onDismiss,
  className,
  ...props
}: AnnouncementBarProps): React.JSX.Element | null {
  const [isVisible, setIsVisible] = React.useState(true);

  React.useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === message) setIsVisible(false);
    } catch {
      // Storage blocked: keep the bar.
    }
  }, [message]);

  if (!isVisible) return null;

  const dismiss = (): void => {
    setIsVisible(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, message);
    } catch {
      // Storage blocked: dismissal lasts until the next page.
    }
    onDismiss?.();
  };

  return (
    <aside
      aria-label="Sitewide announcement"
      className={cn('dark relative z-30 bg-canvas py-1.5 text-xs font-medium text-fg-primary', className)}
      {...props}
    >
      <Container size="standard" className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2 text-center">
          {badge && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
              {badge}
            </span>
          )}
          <span className="max-w-full truncate">{message}</span>
          {actionText && actionHref && (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-1 font-bold text-accent underline-offset-4 hover:underline"
            >
              {actionText}
              <ArrowRight className="size-3 rtl-mirror" aria-hidden="true" />
            </Link>
          )}
        </div>
        {dismissible && (
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss announcement"
            className="shrink-0 cursor-pointer rounded-full p-1 text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg-primary"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </Container>
    </aside>
  );
}
