import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Membership",
  "eyebrow": "Aureon",
  "description": "A paid membership programme is not offered at present.",
  "sections": [
    {
      "title": "What you get without one",
      "list": [
        "One cart across all approved stores.",
        "Automatic promotions at checkout.",
        "30-day returns from delivery."
      ]
    }
  ],
  "links": [
    {
      "label": "See current deals",
      "href": "/deals"
    }
  ]
};

export const metadata: Metadata = {
  title: "Membership | Aureon",
  description: content.description,
  alternates: { canonical: '/prime' },
};

export default function PrimePage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
