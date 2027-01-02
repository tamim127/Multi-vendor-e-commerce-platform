import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Shipping",
  "eyebrow": "Support",
  "description": "Delivery options and how split orders work.",
  "sections": [
    {
      "title": "Delivery options",
      "list": [
        "Standard: estimated 3 to 5 business days.",
        "Express: estimated 1 to 2 business days, plus 15.00 USD for each store package."
      ]
    },
    {
      "title": "Split shipments",
      "body": [
        "Each store ships its own items, so one order can arrive in several packages with separate statuses."
      ]
    },
    {
      "title": "Costs and tax",
      "body": [
        "The exact shipping fee and tax are shown at checkout before you place the order. Tax is calculated after discounts."
      ]
    }
  ],
  "links": [
    {
      "label": "Track an order",
      "href": "/orders/track"
    },
    {
      "label": "Contact us",
      "href": "/contact"
    }
  ]
};

export const metadata: Metadata = {
  title: "Shipping | Aureon",
  description: content.description,
  alternates: { canonical: '/shipping' },
};

export default function ShippingPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
