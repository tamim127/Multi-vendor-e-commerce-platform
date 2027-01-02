'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { formatDate, humanize, Panel, QueryView } from '@/features/console/ui';

export interface AuditEntry {
  action: string;
  actorName: string;
  outcome: string;
  at: string;
}

/** Back link, loading and not-found handling for one record. */
export function DetailPage<T>({
  url,
  back,
  noun,
  children,
}: {
  url: string;
  back: string;
  noun: string;
  children: (data: T, reload: () => Promise<void>) => React.ReactNode;
}): React.JSX.Element {
  const query = useApi<T>(url);
  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="lg" className="-ms-3">
        <Link href={back}>
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          Back to list
        </Link>
      </Button>
      {query.error?.status === 404 ? (
        <EmptyState icon={SearchX} title={`${noun} not found`} description="It may have been removed, or the link is wrong." />
      ) : (
        <QueryView query={query}>{(data) => <div className="space-y-6">{children(data, query.reload)}</div>}</QueryView>
      )}
    </div>
  );
}

export function History({ entries }: { entries: AuditEntry[] }): React.JSX.Element {
  return (
    <Panel title="History">
      {entries.length === 0 ? (
        <p className="text-sm text-fg-muted">No recorded actions.</p>
      ) : (
        <ol className="divide-y divide-border-subtle text-sm">
          {entries.map((e, i) => (
            <li key={`${e.at}-${i}`} className="flex flex-wrap justify-between gap-2 py-2.5">
              <span>
                {humanize(e.action.toLowerCase())} by <strong>{e.actorName}</strong>
              </span>
              <span className="text-xs text-fg-muted">{formatDate(e.at, true)}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
