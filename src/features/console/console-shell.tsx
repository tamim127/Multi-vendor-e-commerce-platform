'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, Moon, Store, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { BrandMark } from '@/components/brand/brand-mark';
import { Button } from '@/components/ui/button/button';
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer/drawer';
import { PageHeader } from '@/components/ui/page/page';
import { useAuth } from '@/features/auth/context/auth-context';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

export interface ConsoleNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface ConsoleShellProps {
  area: string;
  nav: ConsoleNavItem[];
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  /** Extra block above the navigation, e.g. a store picker. */
  sidebarHeader?: React.ReactNode;
  children: React.ReactNode;
}

function NavList({
  nav,
  root,
  onNavigate,
}: {
  nav: ConsoleNavItem[];
  root: string;
  onNavigate?: () => void;
}): React.JSX.Element {
  const pathname = usePathname() ?? root;
  return (
    <ul className="space-y-1">
      {nav.map(({ href, label, icon: Icon }) => {
        const active =
          href === root ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors',
                active
                  ? 'bg-accent text-accent-foreground'
                  : 'text-fg-secondary hover:bg-surface-muted hover:text-fg-primary'
              )}
            >
              <Icon className="size-4 shrink-0" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The one sidebar and header used by the seller and admin consoles. */
export function ConsoleShell({
  area,
  nav,
  title,
  subtitle,
  actions,
  sidebarHeader,
  children,
}: ConsoleShellProps): React.JSX.Element {
  const { customer, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const root = nav[0]!.href;

  const footer = (
    <div className="space-y-1 border-t border-border-subtle pt-3">
      <Button asChild variant="ghost" size="lg" className="w-full justify-start">
        <Link href="/">
          <Store className="size-4" aria-hidden="true" />
          View storefront
        </Link>
      </Button>
      <Button
        variant="ghost"
        size="lg"
        className="w-full justify-start"
        onClick={() => void logout()}
        leftIcon={<LogOut className="size-4 rtl:rotate-180" />}
      >
        Sign out
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-fg-primary lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside
        data-lenis-prevent=""
        className="sticky top-0 hidden h-screen flex-col gap-4 overflow-y-auto border-e border-border-subtle bg-surface p-4 lg:flex"
      >
        <BrandMark />
        <p className="text-overline px-4 text-primary">{area}</p>
        {sidebarHeader}
        <nav aria-label={area} className="flex-1">
          <NavList nav={nav} root={root} />
        </nav>
        {footer}
      </aside>

      <div className="min-w-0">
        <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border-subtle px-4 sm:px-6">
          <Drawer open={menuOpen} onOpenChange={setMenuOpen}>
            <DrawerTrigger asChild>
              <Button variant="icon" size="lg" className="lg:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </DrawerTrigger>
            <DrawerContent side="left" className="flex flex-col gap-4" aria-describedby={undefined}>
              <DrawerTitle className="text-overline text-primary">{area}</DrawerTitle>
              {sidebarHeader}
              <nav aria-label={area} className="flex-1">
                <NavList nav={nav} root={root} onNavigate={() => setMenuOpen(false)} />
              </nav>
              {footer}
            </DrawerContent>
          </Drawer>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold lg:text-fg-muted">
            {area}
          </span>
          <Button
            variant="icon"
            size="lg"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Use light theme' : 'Use dark theme'}
          >
            {resolvedTheme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
          <span
            title={customer?.email}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold uppercase text-accent-foreground"
          >
            {customer?.firstName.charAt(0)}
            {customer?.lastName.charAt(0)}
          </span>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
          <PageHeader title={title} description={subtitle} actions={actions} />
          <motion.div
            key={pathname}
            initial={reduce ? false : { y: 12 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
