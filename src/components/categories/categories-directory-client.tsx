'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Laptop, Shirt, Home, Sparkles } from 'lucide-react';
import { Stagger } from '@/components/motion/reveal';
import { defaultMegaMenuCategories } from '@/config/navigation';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  laptop: Laptop,
  shirt: Shirt,
  home: Home,
  sparkles: Sparkles,
};

export function CategoriesDirectoryClient(): React.JSX.Element {
  return (
    <Stagger className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {defaultMegaMenuCategories.map((category) => {
        const Icon = ICONS[category.icon ?? ''] ?? Sparkles;
        return (
          <div
            key={category.id}
            className="surface-card group flex flex-col justify-between p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent/60"
          >
            <div>
              <div className="mb-5 flex items-center gap-3 border-b border-border-subtle pb-4">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-primary transition-transform group-hover:scale-110">
                  <Icon className="size-5" />
                </span>
                <h2 className="text-lg font-bold text-fg-primary">{category.label}</h2>
              </div>

              <div className="space-y-4">
                {category.columns.map((column) => (
                  <div key={column.id} className="space-y-2">
                    <h3 className="text-overline text-fg-muted">{column.title}</h3>
                    <div className="flex flex-wrap gap-2">
                      {column.items.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className="rounded-full border border-border-subtle bg-surface-muted px-3 py-1.5 text-xs text-fg-secondary transition-colors hover:border-accent hover:bg-accent/15 hover:text-fg-primary"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Link
              href={category.href}
              className="mt-8 inline-flex items-center gap-1.5 border-t border-border-subtle pt-4 text-xs font-bold text-primary"
            >
              Explore all {category.label}
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1 rtl-mirror" />
            </Link>
          </div>
        );
      })}
    </Stagger>
  );
}
