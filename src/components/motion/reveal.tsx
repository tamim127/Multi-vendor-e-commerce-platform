'use client';

import * as React from 'react';
import { gsap, useGSAP, canAnimate } from './gsap';

export interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Seconds before the animation starts. */
  delay?: number;
  /** Vertical offset in px. */
  y?: number;
}

/** Fades and lifts its content in once, when scrolled into view. */
export function Reveal({ delay = 0, y = 28, children, ...props }: RevealProps): React.JSX.Element {
  const ref = React.useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ref.current || !canAnimate()) return;
      gsap.from(ref.current, {
        y,
        opacity: 0,
        delay,
        duration: 0.8,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: ref.current, start: 'top 90%', once: true },
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} {...props}>
      {children}
    </div>
  );
}

export interface StaggerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Seconds between children. */
  each?: number;
  y?: number;
}

/** Like Reveal, but animates each direct child in sequence. Use it as the grid element itself. */
export function Stagger({ each = 0.07, y = 24, children, ...props }: StaggerProps): React.JSX.Element {
  const ref = React.useRef<HTMLDivElement>(null);
  const count = React.Children.count(children);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !el.children.length || !canAnimate()) return;
      const items = Array.from(el.children);
      // CSS transitions on cards would fight the tween.
      gsap.set(items, { transition: 'none' });
      gsap.from(items, {
        y,
        opacity: 0,
        duration: 0.7,
        ease: 'expo.out',
        stagger: each,
        clearProps: 'transform,opacity,transition',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    },
    { scope: ref, dependencies: [count], revertOnUpdate: true }
  );

  return (
    <div ref={ref} {...props}>
      {children}
    </div>
  );
}
