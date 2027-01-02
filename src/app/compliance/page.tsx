import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Compliance",
  "eyebrow": "Legal",
  "description": "How listings and stores are checked.",
  "sections": [
    {
      "title": "Store approval",
      "body": [
        "New stores are reviewed by an administrator before they can sell, and can be suspended."
      ]
    },
    {
      "title": "Moderation",
      "body": [
        "Products and reviews can be moderated. Report a listing through the contact form."
      ]
    },
    {
      "title": "Certifications",
      "body": [
        "No third-party compliance certification is claimed."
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
  title: "Compliance | Aureon",
  description: content.description,
  alternates: { canonical: '/compliance' },
};

export default function CompliancePage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
