import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Security",
  "eyebrow": "Legal",
  "description": "Measures in place, and how to report a problem.",
  "sections": [
    {
      "title": "Protections",
      "list": [
        "Passwords are hashed with Argon2id.",
        "Session cookies are HTTP-only and writes are protected against cross-site requests.",
        "Sign-in and public forms are rate limited."
      ]
    },
    {
      "title": "Report a vulnerability",
      "body": [
        "Send details through the contact form with \"Security\" in the subject. Please do not access data that is not yours."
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
  title: "Security | Aureon",
  description: content.description,
  alternates: { canonical: '/security' },
};

export default function SecurityPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
