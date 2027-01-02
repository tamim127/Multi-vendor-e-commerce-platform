import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Wholesale",
  "eyebrow": "Business",
  "description": "Buying in quantity for a business.",
  "sections": [
    {
      "title": "How to ask",
      "body": [
        "Self-service wholesale pricing is not available. Send us the products and quantities you need through the contact form."
      ]
    }
  ],
  "links": [
    {
      "label": "Contact us",
      "href": "/contact"
    },
    {
      "label": "Browse products",
      "href": "/products"
    }
  ]
};

export const metadata: Metadata = {
  title: "Wholesale | Aureon",
  description: content.description,
  alternates: { canonical: '/wholesale' },
};

export default function WholesalePage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
