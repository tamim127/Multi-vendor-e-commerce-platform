'use client';

import type { ToastVariant } from './toast';

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

export type ToastInput = Partial<Omit<ToastItem, 'id' | 'title'>> & { title: string };

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit(next: ToastItem[]): void {
  items = next;
  listeners.forEach((listener) => listener());
}

export function dismissToast(id: number): void {
  emit(items.filter((item) => item.id !== id));
}

/** Show a toast from anywhere on the client. Returns its id. */
export function toast({ variant = 'info', duration = 4500, ...rest }: ToastInput): number {
  const id = nextId++;
  emit([...items.slice(-3), { id, variant, duration, ...rest }]);
  if (duration > 0 && variant !== 'loading') setTimeout(() => dismissToast(id), duration);
  return id;
}

export const toastStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: (): ToastItem[] => items,
};
