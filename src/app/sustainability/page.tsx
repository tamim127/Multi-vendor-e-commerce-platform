import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Sustainability",
  "eyebrow": "Company",
  "description": "Where we stand today, without claims we cannot back up.",
  "sections": [
    {
      "title": "Current position",
      "body": [
        "We have not yet published measured emissions or packaging data, so we do not make carbon-neutral or offset claims."
      ]
    },
    {
      "title": "What helps now",
      "list": [
        "Orders are grouped into one package per store.",
        "Returns are requested online, with no printed form needed to start one."
      ]
    }
  ],
  "links": [
    {
      "label": "Contact us",
      "href": "/contact"
    }
  ]
};

export const metadata: Metadata = {
  title: "Sustainability | Aureon",
  description: content.description,
  alternates: { canonical: '/sustainability' },
};

export default function SustainabilityPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
