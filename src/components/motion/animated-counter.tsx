'use client';

import * as React from 'react';
import { gsap, useGSAP, canAnimate } from './gsap';

export interface AnimatedCounterProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number;
  /** Formats each frame, e.g. money or percentages. */
  format?: (value: number) => string;
  duration?: number;
}

const defaultFormat = (v: number): string => Math.round(v).toLocaleString('en-US');

/** Counts up to `value` when first seen. Server output is already the final value. */
export function AnimatedCounter({
  value,
  format = defaultFormat,
  duration = 1.4,
  ...props
}: AnimatedCounterProps): React.JSX.Element {
  const ref = React.useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !canAnimate()) return;
      const state = { v: 0 };
      gsap.to(state, {
        v: value,
        duration,
        ease: 'power3.out',
        onUpdate: () => {
          el.textContent = format(state.v);
        },
        onComplete: () => {
          el.textContent = format(value);
        },
        scrollTrigger: { trigger: el, start: 'top 95%', once: true },
      });
    },
    { scope: ref, dependencies: [value], revertOnUpdate: true }
  );

  return (
    <span ref={ref} {...props}>
      {format(value)}
    </span>
  );
}
