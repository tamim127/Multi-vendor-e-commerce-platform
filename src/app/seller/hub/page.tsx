import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AppShell } from '@/components/layout/shell/app-shell';
import { Container } from '@/components/layout/container/container';
import { Stagger } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button/button';
import { PageHeader } from '@/components/ui/page/page';

export const metadata: Metadata = {
  title: 'Seller hub | Aureon Marketplace',
  description: 'What you can do as a seller, from application to delivery.',
};

const CARDS = [
  {
    "title": "Apply",
    "text": "Send your store and business details. Every application is reviewed before you can sell.",
    "href": "/seller/register",
    "cta": "Start an application"
  },
  {
    "title": "List products",
    "text": "Create a new product or add your offer to one already in the catalog. New products are moderated.",
    "href": "/seller/products",
    "cta": "Manage listings"
  },
  {
    "title": "Keep stock accurate",
    "text": "Stock reserved by unpaid orders is held back automatically. Adjust the rest with a reason.",
    "href": "/seller/inventory",
    "cta": "Open inventory"
  },
  {
    "title": "Fulfil orders",
    "text": "Once an order is paid, ship your package and record the carrier and tracking number.",
    "href": "/seller/orders",
    "cta": "View orders"
  },
  {
    "title": "Track results",
    "text": "Paid revenue, package counts and daily trends for your store.",
    "href": "/seller/analytics",
    "cta": "See analytics"
  },
  {
    "title": "Draft better copy",
    "text": "Generate titles, descriptions and search terms, then edit them before using them.",
    "href": "/seller/ai",
    "cta": "Open AI studio"
  }
];

export default function SellerHubPage(): React.JSX.Element {
  return (
    <AppShell>
      <Container size="standard" className="py-10 md:py-14">
        <PageHeader
          eyebrow="Sell on Aureon"
          title="Seller hub"
          description="What you can do as a seller, from application to delivery."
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
