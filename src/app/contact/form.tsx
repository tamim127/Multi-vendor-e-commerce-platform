'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { PublicForm, type PublicFormField } from '@/components/forms/public-form';

export function ContactForm(): React.JSX.Element {
  const subject = useSearchParams()?.get('subject') ?? undefined;

  return (
    <PublicForm<{ reference: string }>
      endpoint="/api/contact"
      submitLabel="Send message"
      fields={[{"name":"name","label":"Name","required":true},{"name":"email","label":"Email","type":"email","required":true},{"name":"subject","label":"Subject","required":true},{"name":"orderId","label":"Order number (optional)"},{"name":"message","label":"Message","type":"textarea","required":true,"minLength":10,"maxLength":5000}].map((f) => (f.name === 'subject' ? { ...f, defaultValue: subject } : f)) as PublicFormField[]}
      success={(data) => `Message received. Your reference is ${data.reference}.`}
    />
  );
}
