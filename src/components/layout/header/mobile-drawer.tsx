'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Store, HelpCircle, PackageSearch, Sun, Moon, Laptop, User } from 'lucide-react';
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer/drawer';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion/accordion';
import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import { defaultMegaMenuCategories, primaryNavigationLinks } from '@/config/navigation';
import { useTheme } from '@/lib/theme/theme-context';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/features/auth';
import { LanguageSelector } from '@/components/layout/header/language-selector';

export interface MobileDrawerProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

const THEMES = [
  { value: 'light', label: 'Light mode', icon: Sun },
  { value: 'dark', label: 'Dark mode', icon: Moon },
  { value: 'system', label: 'System preference', icon: Laptop },
] as const;

const SERVICES = [
  { href: '/seller/register', label: 'Become a Seller', icon: Store },
  { href: '/orders/track', label: 'Track Order', icon: PackageSearch },
  { href: '/help', label: 'Help & Support', icon: HelpCircle },
];

export function MobileDrawer({
  open: controlledOpen,
  onOpenChange,
  className,
}: MobileDrawerProps): React.JSX.Element {
  const [innerOpen, setInnerOpen] = React.useState(false);
  const open = controlledOpen ?? innerOpen;
  const setOpen = (next: boolean): void => {
    setInnerOpen(next);
    onOpenChange?.(next);
  };
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { isRtl } = useI18n();
  const { customer, logout } = useAuth();

  // Close after any navigation.
  React.useEffect(() => {
    setInnerOpen(false);
  }, [pathname]);

  const close = (): void => setOpen(false);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <button
          type="button"
          aria-label="Open mobile navigation menu"
          className={cn(
            'flex size-11 cursor-pointer items-center justify-center rounded-full text-fg-primary transition-colors hover:bg-surface-muted',
            className
          )}
        >
          <Menu className="size-5.5" />
        </button>
      </DrawerTrigger>

      <DrawerContent side={isRtl ? 'right' : 'left'} className="flex w-[86vw] max-w-sm flex-col p-0">
        <DrawerHeader className="border-b border-border-subtle bg-aurora p-5 text-start">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <User className="size-5" />
            </span>
            <div className="text-start">
              <DrawerTitle className="text-sm font-bold">
                {customer ? `Hi, ${customer.firstName}` : 'Welcome to Aureon'}
              </DrawerTitle>
              <DrawerDescription className="text-xs">
                {customer ? customer.email : 'Sign in for orders and saved items'}
              </DrawerDescription>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-3">
            {customer ? (
              <>
                <Button size="sm" asChild>
                  <Link href="/account" onClick={close}>
                    My Account
                  </Link>
                </Button>
                <Button
                  size="sm"
                  variant="tertiary"
                  onClick={() => {
                    close();
                    void logout();
                  }}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" asChild>
                  <Link href="/account/login" onClick={close}>
                    Sign In
                  </Link>
                </Button>
                <Button size="sm" variant="tertiary" asChild>
                  <Link href="/account/register" onClick={close}>
                    Register
                  </Link>
                </Button>
              </>
            )}
          </div>
        </DrawerHeader>

        <div className="flex-1 space-y-6 p-5" data-lenis-prevent>
          <ul>
            {primaryNavigationLinks.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={close}
                  className="flex items-center justify-between py-2.5 text-sm font-semibold text-fg-primary hover:text-primary"
                >
                  {item.label}
                  {item.badge && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          <div className="border-t border-border-subtle pt-4">
            <span className="text-overline text-fg-muted">Shop by category</span>
            <Accordion type="single" collapsible className="w-full">
              {defaultMegaMenuCategories.map((category) => (
                <AccordionItem key={category.id} value={category.id}>
                  <AccordionTrigger className="py-3 text-sm font-semibold">
                    {category.label}
                  </AccordionTrigger>
                  <AccordionContent className="pb-3 ps-3">
                    <Link
                      href={category.href}
                      onClick={close}
                      className="block py-1.5 text-sm font-semibold text-primary"
                    >
                      All {category.label}
                    </Link>
                    {category.columns
                      .flatMap((column) => column.items)
                      .map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={close}
                          className="block py-1.5 text-sm text-fg-secondary hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      ))}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          <ul className="space-y-1">
            {SERVICES.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={close}
                  className="flex items-center gap-3 py-2 text-sm font-medium text-fg-secondary hover:text-primary"
                >
                  <Icon className="size-4 text-primary" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border-subtle bg-surface-muted p-4">
          <LanguageSelector />
          <div className="flex gap-1 rounded-full border border-border-subtle bg-surface p-1">
            {THEMES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                aria-label={label}
                aria-pressed={theme === value}
                className={cn(
                  'flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors',
                  theme === value ? 'bg-accent text-accent-foreground' : 'text-fg-muted hover:text-fg-primary'
                )}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
