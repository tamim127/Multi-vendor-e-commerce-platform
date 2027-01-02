import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminAuditLogsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Audit logs | Aureon Admin',
  description: 'Who did what, and when.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Audit logs" subtitle="Who did what, and when.">
      <AdminAuditLogsView />
    </AdminLayout>
  );
}
