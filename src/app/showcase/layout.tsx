import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Internal component demos; never served in production. */
export default function InternalDemoLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  if (process.env.NODE_ENV === 'production') notFound();
  return <>{children}</>;
}
