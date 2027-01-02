'use client';

import * as React from 'react';
import { useAuth } from '@/features/auth/context/auth-context';
import type { Customer } from '@/domains/customer/types/customer';

let selectedId: string | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

type Membership = NonNullable<Customer['sellerMemberships']>[number];

export interface ActiveStore {
  store: Membership | undefined;
  memberships: Membership[];
  approved: boolean;
  apiPath: (path: string) => string | null;
  select: (sellerId: string) => void;
}

/** The seller membership the console is working on, taken from the signed-in account. */
export function useActiveStore(): ActiveStore {
  const { customer } = useAuth();
  const memberships = customer?.sellerMemberships ?? [];
  const id = React.useSyncExternalStore(
    subscribe,
    () => selectedId,
    () => null
  );
  const store = memberships.find((m) => m.sellerId === id) ?? memberships[0];

  /** Adds `sellerId` to a seller API path; null until the store is known. */
  const apiPath = (path: string): string | null =>
    store
      ? `${path}${path.includes('?') ? '&' : '?'}sellerId=${encodeURIComponent(store.sellerId)}`
      : null;

  return {
    store,
    memberships,
    approved: store?.sellerStatus === 'approved',
    apiPath,
    select: (sellerId: string) => {
      selectedId = sellerId;
      listeners.forEach((l) => l());
    },
  };
}
