'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ShieldCheck, Store, Truck } from 'lucide-react';
import { BrandMark } from '@/components/brand/brand-mark';

const POINTS = [
  { icon: Store, text: 'Independent merchants, reviewed before they can sell' },
  { icon: Truck, text: 'Follow every package of an order from one place' },
  { icon: ShieldCheck, text: 'Passwords are hashed and sessions can be ended from your settings' },
];

/** Split layout for sign in, registration and recovery pages. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}): React.JSX.Element {
  const reduce = useReducedMotion();
  return (
    <div className="bg-aurora">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-14">
        <aside className="dark relative hidden overflow-hidden rounded-3xl border border-border-subtle bg-canvas p-10 text-fg-primary lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden="true"
            className="absolute -end-24 -top-24 size-80 rounded-full bg-accent/20 blur-3xl motion-safe:animate-float"
          />
          <BrandMark />
          <div className="relative space-y-6">
            <p className="font-serif text-4xl font-semibold leading-tight tracking-tight">
              A marketplace that <span className="theme-gold-text">keeps its promises</span>.
            </p>
            <ul className="space-y-4 text-sm text-fg-secondary">
              {POINTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="pt-2">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <motion.div
          initial={reduce ? false : { y: 18 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="surface-card mx-auto w-full max-w-lg self-center p-6 sm:p-9"
        >
          <span className="text-overline text-primary">Aureon account</span>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-fg-primary">
            {title}
          </h1>
          <p className="mt-2 text-sm text-fg-muted">{subtitle}</p>
          <div className="mt-6 space-y-5">{children}</div>
          {footer && (
            <div className="mt-6 border-t border-border-subtle pt-5 text-center text-sm text-fg-muted">
              {footer}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
