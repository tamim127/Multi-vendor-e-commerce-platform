import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "About Aureon",
  "eyebrow": "Company",
  "description": "Aureon is a marketplace where approved independent stores sell to shoppers through one cart and one checkout.",
  "sections": [
    {
      "title": "How it works",
      "body": [
        "Stores apply to sell and are reviewed before their products can be listed. One product can be offered by several stores, so you can compare price, condition and delivery on the product page.",
        "An order with items from several stores is split into one package per store, each tracked separately."
      ]
    },
    {
      "title": "What you can rely on",
      "list": [
        "Reviews can only be written for products that were delivered to the reviewer.",
        "Returns can be requested within 30 days of delivery.",
        "This deployment runs payments in test mode: no money is charged."
      ]
    }
  ],
  "links": [
    {
      "label": "Browse stores",
      "href": "/stores"
    },
    {
      "label": "Sell on Aureon",
      "href": "/seller/register"
    }
  ]
};

export const metadata: Metadata = {
  title: "About Aureon | Aureon",
  description: content.description,
  alternates: { canonical: '/about' },
};

export default function AboutPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
