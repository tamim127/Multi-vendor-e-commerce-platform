'use client';

import * as React from 'react';
import { formatDate, humanize, StatusBadge } from '@/features/console/ui';
import { AdminList } from './admin-list';

interface AuditRow {
  id: string;
  timestamp: string;
  actor: { name: string; role: string };
  action: string;
  targetType: string;
  targetId: string;
  outcome: string;
  metadata?: Record<string, unknown>;
}

export function AdminAuditLogsView(): React.JSX.Element {
  return (
    <AdminList<AuditRow>
      url="/api/admin/audit-logs"
      label="Audit log"
      rowKey={(r) => r.id}
      searchPlaceholder="Search by actor, action or target"
      searchText={(r) => `${r.actor.name} ${r.action} ${r.targetType} ${r.targetId}`}
      status={{ of: (r) => r.outcome, options: ['success', 'failure'] }}
      empty="No audit events yet"
      columns={() => [
        { header: 'When', cell: (r) => formatDate(r.timestamp, true), className: 'whitespace-nowrap' },
        { header: 'Actor', cell: (r) => `${r.actor.name} (${humanize(r.actor.role)})` },
        { header: 'Action', cell: (r) => humanize(r.action.toLowerCase()) },
        { header: 'Target', cell: (r) => <span className="font-mono text-xs">{r.targetType} {r.targetId}</span> },
        {
          header: 'Details',
          cell: (r) =>
            r.metadata && Object.keys(r.metadata).length ? (
              <code className="block max-w-56 truncate text-xs text-fg-muted" title={JSON.stringify(r.metadata)}>
                {JSON.stringify(r.metadata)}
              </code>
            ) : (
              '-'
            ),
        },
        { header: 'Outcome', cell: (r) => <StatusBadge status={r.outcome} /> },
      ]}
    />
  );
}
