import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout } from '@/features/seller';
import { SellerAiToolsView } from '@/features/ai/seller-ai/seller-ai-tools-view';

export const metadata: Metadata = { title: 'AI Studio | Aureon Seller Console' };

export default function Page(): React.JSX.Element {
  return (
    <SellerLayout title="AI studio" subtitle="Draft listing titles, descriptions and search copy.">
      <SellerAiToolsView />
    </SellerLayout>
  );
}
