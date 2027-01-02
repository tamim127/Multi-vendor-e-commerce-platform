import * as React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/shell/app-shell';
import { Reveal } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button/button';
import { PageHeader } from '@/components/ui/page/page';

export interface InfoSection {
  title: string;
  body?: string[];
  list?: string[];
}

export interface InfoPageProps {
  title: string;
  eyebrow?: string;
  description: string;
  sections?: InfoSection[];
  faqs?: { q: string; a: string }[];
  links?: { label: string; href: string }[];
}

/** Layout shared by the company, help and legal pages. */
export function InfoPage({ title, eyebrow, description, sections, faqs, links }: InfoPageProps): React.JSX.Element {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 md:py-12">
        <PageHeader
          title={title}
          eyebrow={eyebrow}
          description={description}
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: title }]}
        />
        <div className="space-y-4">
          {sections?.map((s) => (
            <Reveal key={s.title}>
              <section className="surface-card space-y-3 p-6">
                <h2 className="text-lg font-semibold text-fg-primary">{s.title}</h2>
                {s.body?.map((p) => (
                  <p key={p} className="text-sm leading-relaxed text-fg-secondary">{p}</p>
                ))}
                {s.list && (
                  <ul className="list-disc space-y-1.5 ps-5 text-sm text-fg-secondary">
                    {s.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            </Reveal>
          ))}
          {faqs?.map((f) => (
            <details key={f.q} className="surface-card group p-5">
              <summary className="cursor-pointer text-sm font-semibold text-fg-primary">{f.q}</summary>
              <p className="pt-3 text-sm leading-relaxed text-fg-secondary">{f.a}</p>
            </details>
          ))}
        </div>
        {links && (
          <div className="mt-8 flex flex-wrap gap-3">
            {links.map((l, i) => (
              <Button key={l.href} asChild variant={i === 0 ? 'primary' : 'secondary'}>
                <Link href={l.href}>{l.label}</Link>
              </Button>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
