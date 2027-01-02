import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminReviewsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Reviews | Aureon Admin',
  description: 'Moderate product reviews.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Reviews" subtitle="Moderate product reviews.">
      <AdminReviewsView />
    </AdminLayout>
  );
}
