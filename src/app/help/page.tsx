import * as React from 'react';
import type { Metadata } from 'next';
import { InfoPage, type InfoPageProps } from '@/components/info/info-page';

const content: InfoPageProps = {
  "title": "Help centre",
  "eyebrow": "Support",
  "description": "Answers to common questions about orders, payment and returns.",
  "faqs": [
    {
      "q": "Where is my order?",
      "a": "Open Track order and enter your order number with the email used at checkout."
    },
    {
      "q": "How do I return something?",
      "a": "Sign in, open Returns, choose a delivered order and select the items. Returns are accepted for 30 days from delivery."
    },
    {
      "q": "How do coupons work?",
      "a": "Enter the code at checkout. Promotions apply automatically first, then one coupon applies to what remains."
    },
    {
      "q": "Will my card be charged?",
      "a": "No. Payments on this site run in test mode and no money moves."
    },
    {
      "q": "Can I cancel an order?",
      "a": "Yes, from your order page, as long as nothing in it has shipped."
    },
    {
      "q": "How do I write a review?",
      "a": "Open the product page after your item has been delivered and use the Reviews tab."
    }
  ],
  "links": [
    {
      "label": "Track an order",
      "href": "/orders/track"
    },
    {
      "label": "Start a return",
      "href": "/returns"
    },
    {
      "label": "Contact us",
      "href": "/contact"
    }
  ]
};

export const metadata: Metadata = {
  title: "Help centre | Aureon",
  description: content.description,
  alternates: { canonical: '/help' },
};

export default function HelpPage(): React.JSX.Element {
  return <InfoPage {...content} />;
}
