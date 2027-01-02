'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { gsap, useGSAP, canAnimate } from './gsap';

export interface MagneticProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Fraction of the pointer offset the element follows. */
  strength?: number;
}

/** Makes a hero CTA drift toward the pointer. Mouse only. */
export function Magnetic({
  strength = 0.25,
  className,
  children,
  ...props
}: MagneticProps): React.JSX.Element {
  const ref = React.useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !canAnimate() || !window.matchMedia('(pointer: fine)').matches) return;
      const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
      const y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
      const move = (e: PointerEvent): void => {
        const r = el.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * strength);
        y((e.clientY - r.top - r.height / 2) * strength);
      };
      const leave = (): void => {
        x(0);
        y(0);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    { scope: ref }
  );

  return (
    <span ref={ref} className={cn('inline-block', className)} {...props}>
      {children}
    </span>
  );
}
