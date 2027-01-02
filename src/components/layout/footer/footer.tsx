'use client';

import * as React from 'react';
import Link from 'next/link';
import { ShieldCheck, Truck, RefreshCw, Headphones, ArrowRight, ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/container/container';
import { BrandMark } from '@/components/brand/brand-mark';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { useI18n } from '@/lib/i18n';
import type { TranslationKey } from '@/lib/i18n/translations/keys';
import { buildApiHeaders } from '@/lib/http/csrf';
import { defaultFooterSections } from '@/config/navigation';
import type { FooterSection } from '@/types/navigation';

export interface SiteFooterProps extends React.HTMLAttributes<HTMLElement> {
  sections?: FooterSection[];
}

const PROMISES: { icon: typeof Truck; title: TranslationKey; text: TranslationKey; href: string }[] = [
  { icon: Truck, title: 'footer.logistics', text: 'footer.logisticsDesc', href: '/shipping' },
  { icon: ShieldCheck, title: 'footer.escrow', text: 'footer.escrowDesc', href: '/security' },
  { icon: RefreshCw, title: 'footer.returns', text: 'footer.returnsDesc', href: '/returns' },
  { icon: Headphones, title: 'footer.support', text: 'footer.supportDesc', href: '/help' },
];

const LEGAL = [
  { href: '/security', label: 'Security Architecture' },
  { href: '/privacy', label: 'Privacy Framework' },
  { href: '/compliance', label: 'Payment Standards Baseline' },
];

type NewsletterState = 'idle' | 'sending' | 'done' | 'failed';

function Newsletter(): React.JSX.Element {
  const { t } = useI18n();
  const [email, setEmail] = React.useState('');
  const [state, setState] = React.useState<NewsletterState>('idle');

  const submit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!email.trim()) return;
    setState('sending');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: buildApiHeaders(),
        body: JSON.stringify({ email: email.trim() }),
      });
      setState(res.ok ? 'done' : 'failed');
    } catch {
      setState('failed');
    }
  };

  if (state === 'done') {
    return (
      <p role="status" className="rounded-xl border border-success/30 bg-success/10 p-3 text-xs font-medium text-success">
        Thank you. You have been added to our trade newsletter dispatch.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <form onSubmit={submit} className="flex gap-2">
        <Input
          type="email"
          placeholder={t('footer.newsletterPlaceholder')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          aria-label="Corporate email address for trade newsletter"
          className="rounded-full text-xs"
        />
        <Button type="submit" variant="gold" loading={state === 'sending'} className="shrink-0">
          {t('footer.newsletterJoin')}
          <ArrowRight className="size-3.5 rtl-mirror" aria-hidden="true" />
        </Button>
      </form>
      {state === 'failed' && (
        <p role="alert" className="text-xs text-destructive">
          We could not sign you up right now. Please try again later.
        </p>
      )}
    </div>
  );
}

/** Always rendered in the dark (ink) palette, in both themes. */
export function SiteFooter({
  sections = defaultFooterSections,
  className,
  ...props
}: SiteFooterProps): React.JSX.Element {
  const { t } = useI18n();

  return (
    <footer
      role="contentinfo"
      className={cn('dark w-full bg-canvas pb-24 pt-12 text-fg-primary lg:pb-10', className)}
      {...props}
    >
      <Container size="standard">
        <ul className="grid grid-cols-2 gap-3 border-b border-border-subtle pb-10 md:grid-cols-4 md:gap-5">
          {PROMISES.map(({ icon: Icon, title, text, href }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col gap-3 rounded-2xl border border-border-subtle bg-surface p-4 transition-all duration-300 hover:-translate-y-1 hover:border-accent/60 sm:flex-row"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent transition-transform group-hover:scale-110">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block text-xs font-bold uppercase tracking-wider">{t(title)}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-fg-muted">{t(text)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-2 gap-8 border-b border-border-subtle py-12 lg:grid-cols-6">
          <div className="col-span-2 space-y-5">
            <BrandMark className="w-fit" />
            <p className="max-w-sm text-sm leading-relaxed text-fg-muted">
              A multi-vendor marketplace connecting verified independent merchants, suppliers and
              buyers worldwide.
            </p>
            <div className="max-w-sm">
              <span className="mb-2 block text-xs font-bold">{t('footer.newsletterTitle')}</span>
              <Newsletter />
            </div>
          </div>

          {sections.map((section) => (
            <nav key={section.id} aria-label={section.title} className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-accent">{section.title}</h4>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.id}>
                    <Link
                      href={link.href}
                      className="inline-flex items-center gap-1.5 text-xs text-fg-muted transition-all hover:translate-x-1 hover:text-fg-primary"
                    >
                      <span>{link.label}</span>
                      {link.badge && (
                        <span className="rounded-full bg-accent/20 px-1.5 text-[9px] font-bold text-accent">
                          {link.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-xs text-fg-muted sm:flex-row lg:pe-20">
          <p>
            © {new Date().getFullYear()} Marketplace Technologies Corp. {t('footer.copyright')}
          </p>
          <ul className="flex flex-wrap justify-center gap-5">
            {LEGAL.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-fg-primary">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle px-3 py-2 font-semibold transition-all hover:-translate-y-0.5 hover:border-accent hover:text-accent"
          >
            <ArrowUp className="size-3.5" aria-hidden="true" />
            Back to top
          </button>
        </div>
      </Container>
    </footer>
  );
}
