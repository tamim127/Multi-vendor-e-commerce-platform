'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { api } from '@/features/console/api';
import { FormDialog } from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';
import type { SellerPackage } from './seller-types';

type Target = 'processing' | 'shipped' | 'delivered' | 'cancelled';

const COPY: Record<Target, { button: string; title: string; description: string }> = {
  processing: { button: 'Start processing', title: 'Start processing?', description: 'The buyer will see that you are preparing the package.' },
  shipped: { button: 'Mark shipped', title: 'Mark as shipped', description: 'Add the carrier and tracking number the buyer can follow.' },
  delivered: { button: 'Mark delivered', title: 'Mark as delivered?', description: 'This starts the return window.' },
  cancelled: { button: 'Cancel', title: 'Cancel this package?', description: 'Stock is returned and a refund request opens for the buyer. This cannot be undone.' },
};

/** The status changes the server allows for a package in its current state. */
export function allowedTargets(pkg: Pick<SellerPackage, 'status' | 'fulfillable'>): Target[] {
  if (pkg.status === 'shipped') return ['delivered'];
  if (!pkg.fulfillable) return [];
  if (pkg.status === 'pending') return ['processing', 'shipped', 'cancelled'];
  return ['shipped', 'cancelled'];
}

export function FulfilmentActions({
  pkg,
  onChanged,
}: {
  pkg: SellerPackage;
  onChanged: () => Promise<void>;
}): React.JSX.Element {
  const { apiPath, approved } = useActiveStore();
  const [target, setTarget] = React.useState<Target | null>(null);
  const [carrier, setCarrier] = React.useState('');
  const [tracking, setTracking] = React.useState('');
  const targets = approved ? allowedTargets(pkg) : [];

  if (targets.length === 0) {
    return (
      <span className="text-xs text-fg-muted">
        {pkg.paymentStatus === 'pending_payment' ? 'Waiting for payment' : 'No action'}
      </span>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {targets.map((t) => (
          <Button
            key={t}
            variant={t === 'cancelled' ? 'ghost' : 'tertiary'}
            size="lg"
            onClick={() => setTarget(t)}
          >
            {COPY[t].button}
          </Button>
        ))}
      </div>
      <FormDialog
        open={target !== null}
        onOpenChange={(v) => !v && setTarget(null)}
        title={target ? COPY[target].title : ''}
        description={target ? `${pkg.packageNumber}. ${COPY[target].description}` : undefined}
        submitLabel={target === 'cancelled' ? 'Cancel package' : 'Confirm'}
        destructive={target === 'cancelled'}
        onSubmit={async () => {
          if (target === 'shipped' && (!carrier.trim() || !tracking.trim())) {
            throw new Error('Carrier and tracking number are required.');
          }
          await api(apiPath('/api/seller/orders')!, {
            method: 'PATCH',
            body: {
              packageId: pkg.packageId,
              status: target,
              ...(target === 'shipped' ? { carrier: carrier.trim(), trackingNumber: tracking.trim() } : {}),
            },
          });
          await onChanged();
        }}
      >
        {target === 'shipped' && (
          <>
            <Input label="Carrier" required value={carrier} onChange={(e) => setCarrier(e.target.value)} />
            <Input label="Tracking number" required value={tracking} onChange={(e) => setTracking(e.target.value)} />
          </>
        )}
      </FormDialog>
    </>
  );
}
