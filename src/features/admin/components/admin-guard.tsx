'use client';

import * as React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { AuthGuard } from '@/features/auth/components/auth-guard';
import { useAuth } from '@/features/auth/context/auth-context';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/page/page';

export interface AdminGuardProps {
  children: React.ReactNode;
}

/** Hides the console from non-admins. The API enforces each permission itself. */
function AdminOnly({ children }: AdminGuardProps): React.JSX.Element {
  const { customer, logout } = useAuth();
  if (customer?.role === 'admin' && customer.adminRole) return <>{children}</>;
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        icon={ShieldAlert}
        title="Administrators only"
        description="Your account cannot open the admin console."
        action={
          <>
            <Button asChild variant="gold">
              <Link href="/">Back to the marketplace</Link>
            </Button>
            <Button variant="tertiary" onClick={() => void logout()}>
              Sign in as someone else
            </Button>
          </>
        }
      />
    </div>
  );
}

export function AdminGuard({ children }: AdminGuardProps): React.JSX.Element {
  return (
    <AuthGuard>
      <AdminOnly>{children}</AdminOnly>
    </AuthGuard>
  );
}
