import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { PageHeader } from '@/components/ui/page/page';
import { ContactForm } from './form';

export const metadata: Metadata = {
  title: "Contact us | Aureon",
  description: "Send a message to the marketplace team. No confirmation email is sent, so keep the reference shown after sending.",
  alternates: { canonical: '/contact' },
};

export default function ContactPage(): React.JSX.Element {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 md:py-12">
        <PageHeader
          title="Contact us"
          description="Send a message to the marketplace team. No confirmation email is sent, so keep the reference shown after sending."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: "Contact us" }]}
        />
        <React.Suspense>
          <ContactForm />
        </React.Suspense>
      </div>
    </AppShell>
  );
}
