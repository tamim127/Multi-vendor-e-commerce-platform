import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ReturnsCenter } from '@/components/orders/returns-center';
import { PageHeader, SkeletonTable } from '@/components/ui/page/page';

export const metadata: Metadata = {
  title: 'Returns and refunds | Aureon',
  description: 'Request a return within 30 days of delivery.',
  alternates: { canonical: '/returns' },
};

export default function Page(): React.JSX.Element {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 md:py-12">
        <PageHeader
          title="Returns and refunds"
          description="Request a return within 30 days of delivery."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Returns and refunds' }]}
        />
        <React.Suspense fallback={<SkeletonTable rows={3} />}>
          <ReturnsCenter />
        </React.Suspense>
      </div>
    </AppShell>
  );
}
