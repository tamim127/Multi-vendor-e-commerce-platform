'use client';

import * as React from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/page/page';
import { api, useApi } from '@/features/console/api';
import { formatDate, Notice, QueryView, useAction } from '@/features/console/ui';

interface Notification {
  id: string;
  title: string;
  message: string;
  severity: string;
  is_read: boolean;
  target_url: string | null;
  created_at: string;
}

export function AdminNotificationsView(): React.JSX.Element {
  const query = useApi<Notification[]>('/api/admin/notifications');
  const { pending, run } = useAction();
  const mark = (key: string, body: Record<string, unknown>) =>
    run(key, async () => {
      await api('/api/admin/notifications', { method: 'PATCH', body });
      await query.reload();
    });

  return (
    <QueryView query={query}>
      {(list) =>
        list.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" />
        ) : (
          <div className="space-y-3">
            <Button variant="tertiary" size="lg" loading={pending === 'all'} onClick={() => void mark('all', { clearAll: true })}>
              Mark all as read
            </Button>
            {list.map((n) => (
              <Notice key={n.id} tone={n.severity === 'critical' ? 'destructive' : n.severity === 'warning' ? 'warning' : 'info'}>
                <p className={n.is_read ? 'text-fg-muted' : 'font-semibold'}>{n.title}</p>
                <p className="text-fg-secondary">{n.message}</p>
                <p className="mt-1 text-xs text-fg-muted">{formatDate(n.created_at, true)}</p>
                <div className="flex flex-wrap items-center gap-3">
                  {n.target_url?.startsWith('/') && !n.target_url.startsWith('//') && (
                    <Link href={n.target_url} className="text-sm font-semibold text-primary hover:underline">
                      Open
                    </Link>
                  )}
                  {!n.is_read && (
                    <Button variant="link" loading={pending === n.id} onClick={() => void mark(n.id, { notificationId: n.id })}>
                      Mark as read
                    </Button>
                  )}
                </div>
              </Notice>
            ))}
          </div>
        )
      }
    </QueryView>
  );
}
