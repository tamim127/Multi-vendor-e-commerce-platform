import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Careers",
  "eyebrow": "Company",
  "description": "Working on Aureon.",
  "sections": [
    {
      "title": "Open roles",
      "body": [
        "There are no open roles listed at the moment. If you would like to be considered later, send us a short note about what you do."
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
  title: "Careers | Aureon",
  description: content.description,
  alternates: { canonical: '/careers' },
};

export default function CareersPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
