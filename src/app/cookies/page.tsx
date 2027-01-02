import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Cookie policy",
  "eyebrow": "Legal",
  "description": "Only what the site needs to work.",
  "sections": [
    {
      "title": "Cookies",
      "list": [
        "aureon_session: keeps you signed in.",
        "aureon_csrf: protects your actions from other sites.",
        "aureon_guest_cart: remembers your cart before you sign in."
      ]
    },
    {
      "title": "Browser storage",
      "body": [
        "Your language, theme, wishlist, recently viewed products and assistant chat history are kept in your browser. Clearing site data removes them."
      ]
    },
    {
      "title": "Tracking",
      "body": [
        "We do not set advertising or analytics cookies."
      ]
    }
  ],
  "links": [
    {
      "label": "Privacy policy",
      "href": "/privacy"
    }
  ]
};

export const metadata: Metadata = {
  title: "Cookie policy | Aureon",
  description: content.description,
  alternates: { canonical: '/cookies' },
};

export default function CookiesPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
