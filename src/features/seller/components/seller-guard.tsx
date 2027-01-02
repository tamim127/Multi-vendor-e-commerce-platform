'use client';

import * as React from 'react';
import Link from 'next/link';
import { Store } from 'lucide-react';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { useAuth } from '@/features/auth/context/auth-context';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/page/page';
import { useActiveStore } from '../context/active-store';

export interface SellerGuardProps {
  children: React.ReactNode;
}

function StoreGate({ children }: SellerGuardProps): React.JSX.Element {
  const { store } = useActiveStore();
  const { logout } = useAuth();

  if (store && store.sellerStatus !== 'rejected' && store.sellerStatus !== 'suspended') {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        icon={Store}
        title={store ? `${store.sellerName} is ${store.sellerStatus}` : 'You do not have a store yet'}
        description={
          store
            ? 'The seller console is closed for this store. Contact marketplace support for help.'
            : 'Apply to open a store. Applications are reviewed before you can sell.'
        }
        action={
          <>
            <Button asChild variant="gold">
              <Link href={store ? '/contact' : '/seller/register'}>
                {store ? 'Contact support' : 'Apply to sell'}
              </Link>
            </Button>
            <Button asChild variant="tertiary">
              <Link href="/">Back to the marketplace</Link>
            </Button>
            <Button variant="ghost" onClick={() => void logout()}>
              Sign out
            </Button>
          </>
        }
      />
    </div>
  );
}

export function SellerGuard({ children }: SellerGuardProps): React.JSX.Element {
  return (
    <AuthGuard>
      <StoreGate>{children}</StoreGate>
    </AuthGuard>
  );
}
