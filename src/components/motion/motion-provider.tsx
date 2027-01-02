'use client';

import * as React from 'react';
import { MotionConfig } from 'motion/react';
import { SmoothScroll } from './smooth-scroll';

export function MotionProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      {children}
    </MotionConfig>
  );
}
