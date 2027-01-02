import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { PageHeader } from '@/components/ui/page/page';
import { CategoriesDirectoryClient } from '@/components/categories/categories-directory-client';

export const metadata: Metadata = {
  title: 'Categories | Aureon',
  description: 'Browse all product categories.',
  alternates: { canonical: '/categories' },
};

export default function CategoriesPage(): React.JSX.Element {
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Categories"
          description="Start from a department and narrow down."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Categories' }]}
        />
        <CategoriesDirectoryClient />
      </div>
    </AppShell>
  );
}
