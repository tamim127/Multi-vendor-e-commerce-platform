import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AppShell } from '@/components/layout/shell/app-shell';
import { Container } from '@/components/layout/container/container';
import { Stagger } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button/button';
import { PageHeader } from '@/components/ui/page/page';

export const metadata: Metadata = {
  title: 'How fulfilment works | Aureon Marketplace',
  description: 'Sellers pack and ship their own orders. This is the path of a package.',
};

const CARDS = [
  {
    "title": "1. Order paid",
    "text": "The delivery address appears on the package once payment succeeds. Do not ship before that.",
    "href": "/seller/orders",
    "cta": "View orders"
  },
  {
    "title": "2. Processing",
    "text": "Mark the package as processing so the buyer knows you are preparing it.",
    "href": "/seller/orders",
    "cta": "View orders"
  },
  {
    "title": "3. Shipped",
    "text": "Add the carrier and tracking number. Buyers can follow them from their account.",
    "href": "/orders/track",
    "cta": "Order tracking"
  },
  {
    "title": "4. Delivered",
    "text": "Marking delivery starts the 30-day return window.",
    "href": "/returns",
    "cta": "Returns policy"
  },
  {
    "title": "If you cannot ship",
    "text": "Cancel the package. Stock is returned and a refund request is opened for the buyer.",
    "href": "/seller/orders",
    "cta": "View orders"
  }
];

export default function SellerFulfillmentPage(): React.JSX.Element {
  return (
    <AppShell>
      <Container size="standard" className="py-10 md:py-14">
        <PageHeader
          eyebrow="Seller fulfilment"
          title="How fulfilment works"
          description="Sellers pack and ship their own orders. This is the path of a package."
          actions={
            <>
              <Button asChild variant="gold" size="lg">
                <Link href="/seller/register">Apply to sell</Link>
              </Button>
              <Button asChild variant="tertiary" size="lg">
                <Link href="/seller">Seller console</Link>
              </Button>
            </>
          }
        />
        <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="surface-card block space-y-2 p-6 transition-shadow hover:shadow-(--shadow-lift)"
            >
              <h2 className="font-serif text-xl font-semibold text-fg-primary">{card.title}</h2>
              <p className="text-sm leading-relaxed text-fg-secondary">{card.text}</p>
              <span className="text-sm font-semibold text-primary">{card.cta}</span>
            </Link>
          ))}
        </Stagger>
      </Container>
    </AppShell>
  );
}
