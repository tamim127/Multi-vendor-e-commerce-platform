import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { PageHeader } from '@/components/ui/page/page';
import { AffiliateForm } from './form';

export const metadata: Metadata = {
  title: "Affiliate applications | Aureon",
  description: "Tell us about your audience. Applications are stored for review; no email is sent automatically.",
  alternates: { canonical: '/affiliate' },
};

export default function AffiliatePage(): React.JSX.Element {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 md:py-12">
        <PageHeader
          title="Affiliate applications"
          description="Tell us about your audience. Applications are stored for review; no email is sent automatically."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: "Affiliate applications" }]}
        />
        <AffiliateForm />
      </div>
    </AppShell>
  );
}
