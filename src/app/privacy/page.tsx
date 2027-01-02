import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Privacy policy",
  "eyebrow": "Legal",
  "description": "What this marketplace stores about you and why. This is a plain-language template and needs legal review before commercial launch.",
  "sections": [
    {
      "title": "What we store",
      "list": [
        "Account details: name, email and a hashed password.",
        "Orders, delivery addresses, returns and reviews.",
        "Messages you send through our forms.",
        "Technical data such as IP address for security and rate limiting."
      ]
    },
    {
      "title": "Why",
      "body": [
        "To run your account, fulfil orders, prevent abuse and answer you."
      ]
    },
    {
      "title": "Who sees it",
      "body": [
        "Stores receive the delivery details needed to ship your items. We do not sell personal data."
      ]
    },
    {
      "title": "Your choices",
      "body": [
        "You can edit your profile and addresses in your account. To request a copy or deletion of your data, contact us."
      ]
    }
  ],
  "links": [
    {
      "label": "Contact us",
      "href": "/contact"
    },
    {
      "label": "Cookie policy",
      "href": "/cookies"
    }
  ]
};

export const metadata: Metadata = {
  title: "Privacy policy | Aureon",
  description: content.description,
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
