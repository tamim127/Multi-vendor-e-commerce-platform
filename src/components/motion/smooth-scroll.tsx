'use client';

import * as React from 'react';
import Lenis from 'lenis';
import { usePathname } from 'next/navigation';
import { useReducedMotion } from '@/lib/theme/reduced-motion';
import { gsap, ScrollTrigger, canAnimate } from './gsap';

/** Containers that keep their own native scrolling. */
const NATIVE_SCROLL = '[data-lenis-prevent], [role="dialog"], [role="listbox"], [role="menu"]';

/**
 * Lenis smooth scrolling driven by the GSAP ticker so ScrollTrigger stays in sync.
 * Off when the user prefers reduced motion. Paused while a Radix overlay locks the body.
 */
export function SmoothScroll(): null {
  const reducedMotion = useReducedMotion();
  const pathname = usePathname();
  const lenisRef = React.useRef<Lenis | null>(null);

  React.useEffect(() => {
    if (reducedMotion || !canAnimate()) return;

    const lenis = new Lenis({
      lerp: 0.11,
      smoothWheel: true,
      anchors: true,
      allowNestedScroll: true,
      prevent: (node) => node.matches(NATIVE_SCROLL),
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number): void => lenis.raf(time * 1000);
    gsap.ticker.add(raf);

    const lockObserver = new MutationObserver(() => {
      if (document.body.hasAttribute('data-scroll-locked')) lenis.stop();
      else lenis.start();
    });
    lockObserver.observe(document.body, { attributeFilter: ['data-scroll-locked'] });

    // Async content changes page height; keep trigger positions correct.
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            clearTimeout(refreshTimer);
            refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
          });
    resizeObserver?.observe(document.body);

    return () => {
      clearTimeout(refreshTimer);
      resizeObserver?.disconnect();
      lockObserver.disconnect();
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Drop leftover inertia after a navigation.
  React.useEffect(() => {
    lenisRef.current?.scrollTo(window.scrollY, { immediate: true, force: true });
  }, [pathname]);

  return null;
}
