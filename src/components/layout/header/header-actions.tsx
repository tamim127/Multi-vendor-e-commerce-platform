import * as React from 'react';
import Link from 'next/link';
import { User, Heart, ShoppingBag, Store } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface HeaderActionProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  compact?: boolean;
}

export interface AccountActionProps extends HeaderActionProps {
  userName?: string;
  subtitle?: string;
}

const actionClass =
  'group relative flex items-center gap-2.5 rounded-full p-1 text-fg-primary transition-colors hover:text-primary';

const bubbleClass =
  'relative flex size-10 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-muted transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-accent group-hover:shadow-md group-active:scale-95';

function CountBadge({ count }: { count: number }): React.JSX.Element | null {
  if (count <= 0) return null;
  return (
    // The key restarts the pop animation whenever the count changes.
    <span
      key={count}
      className="absolute -end-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold tabular-nums text-accent-foreground ring-2 ring-surface animate-in zoom-in-50"
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

export function AccountAction({
  userName,
  subtitle = 'Account & Lists',
  compact = false,
  className,
  ...props
}: AccountActionProps): React.JSX.Element {
  return (
    <Link
      href="/account"
      aria-label={userName ? `Account for ${userName}` : 'Your Account and Orders'}
      className={cn(actionClass, className)}
      {...props}
    >
      <span className={bubbleClass}>
        <User className="size-4.5" />
      </span>
      {!compact && (
        <span className="hidden select-none flex-col text-start leading-tight xl:flex">
          <span className="max-w-28 truncate text-[10px] text-fg-muted">
            {userName ? `Hi, ${userName}` : 'Sign In'}
          </span>
          <span className="text-xs font-bold">{subtitle}</span>
        </span>
      )}
    </Link>
  );
}

export interface WishlistActionProps extends HeaderActionProps {
  count?: number;
}

export function WishlistAction({
  count = 0,
  compact: _compact,
  className,
  ...props
}: WishlistActionProps): React.JSX.Element {
  return (
    <Link
      href="/wishlist"
      aria-label={`Wishlist, ${count} saved items`}
      className={cn(actionClass, className)}
      {...props}
    >
      <span className={bubbleClass}>
        <Heart className="size-4.5" />
        <CountBadge count={count} />
      </span>
    </Link>
  );
}

export interface CartActionProps extends HeaderActionProps {
  itemCount?: number;
  subtotal?: string;
}

export function CartAction({
  itemCount = 0,
  subtotal,
  compact = false,
  className,
  ...props
}: CartActionProps): React.JSX.Element {
  return (
    <Link
      href="/cart"
      aria-label={`Shopping cart, ${itemCount} items`}
      className={cn(actionClass, className)}
      {...props}
    >
      <span className={bubbleClass}>
        <ShoppingBag className="size-4.5" />
        <CountBadge count={itemCount} />
      </span>
      {!compact && subtotal && (
        <span className="hidden flex-col text-start leading-tight xl:flex">
          <span className="text-[10px] text-fg-muted">Cart</span>
          <span className="text-xs font-bold tabular-nums">{subtotal}</span>
        </span>
      )}
    </Link>
  );
}

export function SellerAction({ className, ...props }: HeaderActionProps): React.JSX.Element {
  return (
    <Link
      href="/seller"
      aria-label="Merchant and Seller Portal"
      className={cn(
        'group flex items-center gap-1.5 rounded-full border border-border-subtle px-3.5 py-2 text-xs font-semibold text-fg-secondary transition-all hover:border-accent hover:bg-accent/10 hover:text-fg-primary',
        className
      )}
      {...props}
    >
      <Store className="size-4 text-primary transition-transform group-hover:scale-110" />
      <span className="whitespace-nowrap">Seller Central</span>
    </Link>
  );
}
