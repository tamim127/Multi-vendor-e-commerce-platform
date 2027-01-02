import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/brand/brand-mark';
import { Button } from '@/components/ui/button/button';

export const metadata: Metadata = { title: 'Page not found | Aureon Marketplace' };

const LINKS = [
  { href: '/categories', label: 'Categories' },
  { href: '/deals', label: 'Deals' },
  { href: '/stores', label: 'Stores' },
  { href: '/help', label: 'Help' },
];

export default function NotFound(): React.JSX.Element {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-canvas bg-aurora px-4 text-center">
      <BrandMark />
      <p className="theme-gold-text font-serif text-8xl font-bold motion-safe:animate-float">404</p>
      <h1 className="text-2xl font-semibold text-fg-primary">We could not find that page</h1>
      <p className="max-w-md text-sm text-fg-secondary">
        The link may be old or the item may have been removed.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="gold" asChild>
          <Link href="/">Back to home</Link>
        </Button>
        <Button variant="tertiary" asChild>
          <Link href="/products">Browse products</Link>
        </Button>
      </div>
      <nav aria-label="Helpful links" className="flex gap-5 text-sm text-fg-muted">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="hover:text-primary">
            {link.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
