import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminAnalyticsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Analytics | Aureon Admin',
  description: 'Sales and marketplace figures by period.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Analytics" subtitle="Sales and marketplace figures by period.">
      <AdminAnalyticsView />
    </AdminLayout>
  );
}
