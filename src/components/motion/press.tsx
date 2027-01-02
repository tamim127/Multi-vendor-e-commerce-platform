'use client';

import * as React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

const spring = { type: 'spring', stiffness: 420, damping: 30 } as const;

/** Wrapper that gives a control a springy hover and press. */
export function Pressable(props: HTMLMotionProps<'div'>): React.JSX.Element {
  return <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={spring} {...props} />;
}

/** Card wrapper that lifts on hover. */
export function HoverLift(props: HTMLMotionProps<'div'>): React.JSX.Element {
  return <motion.div whileHover={{ y: -6 }} transition={spring} {...props} />;
}
