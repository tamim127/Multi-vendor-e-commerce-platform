import * as React from 'react';
import { cn } from '@/lib/utils';
import { DesktopHeader } from '@/components/layout/header/desktop-header';
import { MobileHeader } from '@/components/layout/header/mobile-header';

export interface SiteHeaderProps extends React.HTMLAttributes<HTMLElement> {
  sticky?: boolean;
}

export function SiteHeader({
  sticky = true,
  className,
  ...props
}: SiteHeaderProps): React.JSX.Element {
  return (
    <header
      role="banner"
      // The negative offset lets the desktop utility strip (h-9) scroll away.
      className={cn('z-40 w-full', sticky && 'sticky top-0 lg:-top-9', className)}
      {...props}
    >
      <DesktopHeader />
      <MobileHeader />
    </header>
  );
}
