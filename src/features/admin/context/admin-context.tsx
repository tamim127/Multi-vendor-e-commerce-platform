import * as React from 'react';

/**
 * Admin screens read `/api/admin/*` directly, so there is no shared admin state.
 * Kept as a pass-through because the root layout mounts it.
 */
export function AdminProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <>{children}</>;
}
