import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout } from '@/features/admin';
import { AdminAiView } from '@/features/ai/admin-ai/admin-ai-view';

export const metadata: Metadata = {
  title: 'AI copilot | Aureon Admin',
  description: 'Advisory summaries of marketplace activity.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="AI copilot" subtitle="Advisory summaries of marketplace activity.">
      <AdminAiView />
    </AdminLayout>
  );
}
