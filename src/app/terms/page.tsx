import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Terms of use",
  "eyebrow": "Legal",
  "description": "The basic rules for using the marketplace. This is a plain-language template and needs legal review before commercial launch.",
  "sections": [
    {
      "title": "Accounts",
      "body": [
        "You are responsible for activity under your account and for keeping your password private."
      ]
    },
    {
      "title": "Orders",
      "body": [
        "Stores are the sellers of their items. Unpaid orders hold stock for a limited time and may then be cancelled. Payments currently run in test mode."
      ]
    },
    {
      "title": "Returns",
      "body": [
        "Delivered items can be returned on request within 30 days, subject to review."
      ]
    },
    {
      "title": "Acceptable use",
      "list": [
        "No fraudulent orders or fake reviews.",
        "No listing of counterfeit or unlawful goods.",
        "No automated abuse of the service."
      ]
    }
  ],
  "links": [
    {
      "label": "Contact us",
      "href": "/contact"
    },
    {
      "label": "Privacy policy",
      "href": "/privacy"
    }
  ]
};

export const metadata: Metadata = {
  title: "Terms of use | Aureon",
  description: content.description,
  alternates: { canonical: '/terms' },
};

export default function TermsPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
