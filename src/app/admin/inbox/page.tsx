import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminInboxView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Inbox | Aureon Admin',
  description: 'Messages and sign-ups from the public forms.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Inbox" subtitle="Messages and sign-ups from the public forms.">
      <AdminInboxView />
    </AdminLayout>
  );
}
