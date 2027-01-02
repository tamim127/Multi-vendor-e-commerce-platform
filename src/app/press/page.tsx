import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Press and news",
  "eyebrow": "Company",
  "description": "Media enquiries about Aureon.",
  "sections": [
    {
      "title": "Announcements",
      "body": [
        "No announcements have been published yet."
      ]
    },
    {
      "title": "Media enquiries",
      "body": [
        "Use the contact form and start the subject with \"Press\"."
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
  title: "Press and news | Aureon",
  description: content.description,
  alternates: { canonical: '/press' },
};

export default function PressPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
