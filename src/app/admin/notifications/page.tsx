import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminNotificationsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Notifications | Aureon Admin',
  description: 'Events that need attention.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Notifications" subtitle="Events that need attention.">
      <AdminNotificationsView />
    </AdminLayout>
  );
}
