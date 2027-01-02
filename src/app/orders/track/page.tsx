import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { TrackOrder } from '@/components/orders/track-order';
import { PageHeader, SkeletonTable } from '@/components/ui/page/page';

export const metadata: Metadata = {
  title: 'Track your order | Aureon',
  description: 'Enter your order number and the email used at checkout.',
  alternates: { canonical: '/orders/track' },
};

export default function Page(): React.JSX.Element {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 md:py-12">
        <PageHeader
          title="Track your order"
          description="Enter your order number and the email used at checkout."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Track your order' }]}
        />
        <React.Suspense fallback={<SkeletonTable rows={3} />}>
          <TrackOrder />
        </React.Suspense>
      </div>
    </AppShell>
  );
}
