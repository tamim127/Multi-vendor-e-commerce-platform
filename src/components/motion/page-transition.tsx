'use client';

import * as React from 'react';
import { motion } from 'motion/react';

let hasMounted = false;

/**
 * Cross-fade on client navigations (not on first load, so server HTML is never hidden).
 * Opacity only: a transform here would break sticky and fixed descendants.
 */
export function PageTransition({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [animate] = React.useState(() => hasMounted);
  React.useEffect(() => {
    hasMounted = true;
  }, []);

  return (
    <motion.div
      initial={animate ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
