'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Toast } from './toast';
import { dismissToast, toastStore, type ToastItem } from './toast-store';

const empty: ToastItem[] = [];

/** Mounted once in the root layout. */
export function Toaster(): React.JSX.Element {
  const items = React.useSyncExternalStore(toastStore.subscribe, toastStore.get, () => empty);

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-20 z-[70] flex flex-col items-end gap-2 lg:inset-x-auto lg:right-24 lg:bottom-6">
      <AnimatePresence>
        {items.map((item) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40 }}
            className="w-full max-w-sm"
          >
            <Toast
              variant={item.variant}
              title={item.title}
              description={item.description}
              onDismiss={() => dismissToast(item.id)}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
