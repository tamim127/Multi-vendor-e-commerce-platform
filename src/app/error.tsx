'use client';

import * as React from 'react';
import Link from 'next/link';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button/button';

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}): React.JSX.Element {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error && typeof error === 'object' && 'digest' in error ? String(error.digest) : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas bg-aurora px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-8" />
      </span>
      <h1 className="font-serif text-3xl font-semibold text-fg-primary md:text-4xl">
        Something went wrong
      </h1>
      <p className="max-w-md text-sm text-fg-secondary">
        This page failed to load. Try again, or head back to the storefront.
      </p>
      {digest && <p className="font-mono text-xs text-fg-muted">Reference: {digest}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="gold" onClick={() => retry()} leftIcon={<RefreshCw className="size-4" />}>
          Try again
        </Button>
        <Button variant="tertiary" asChild>
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </main>
  );
}
