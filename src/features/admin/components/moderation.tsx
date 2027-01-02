'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button/button';
import { Textarea } from '@/components/ui/textarea/textarea';
import { api } from '@/features/console/api';
import { FormDialog } from '@/features/console/ui';

export interface Decision {
  value: string;
  label: string;
  destructive?: boolean;
}

/** Buttons for the decisions open on a record; each is confirmed, with an optional note. */
export function Decide({
  url,
  options,
  body,
  noteKey,
  subject,
  onDone,
}: {
  url: string;
  options: Decision[];
  body: (value: string) => Record<string, unknown>;
  /** Request field that carries the note; omit when the endpoint takes none. */
  noteKey?: string;
  subject: string;
  onDone: () => Promise<void>;
}): React.JSX.Element {
  const [choice, setChoice] = React.useState<Decision | null>(null);
  const [note, setNote] = React.useState('');

  if (options.length === 0) return <span className="text-xs text-fg-muted">No action</span>;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Button
            key={o.value}
            variant={o.destructive ? 'ghost' : 'tertiary'}
            size="lg"
            onClick={() => {
              setNote('');
              setChoice(o);
            }}
          >
            {o.label}
          </Button>
        ))}
      </div>
      <FormDialog
        open={choice !== null}
        onOpenChange={(v) => !v && setChoice(null)}
        title={choice ? `${choice.label}?` : ''}
        description={subject}
        submitLabel={choice?.label ?? 'Confirm'}
        destructive={choice?.destructive}
        onSubmit={async () => {
          await api(url, {
            method: 'PATCH',
            body: { ...body(choice!.value), ...(noteKey && note.trim() ? { [noteKey]: note.trim() } : {}) },
          });
          await onDone();
        }}
      >
        {noteKey && <Textarea label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />}
      </FormDialog>
    </>
  );
}

export const sellerDecisions = (status: string): Decision[] =>
  status === 'approved'
    ? [{ value: 'suspended', label: 'Suspend', destructive: true }]
    : status === 'suspended' || status === 'rejected'
      ? [{ value: 'approved', label: status === 'suspended' ? 'Reinstate' : 'Approve' }]
      : [
          { value: 'approved', label: 'Approve' },
          { value: 'rejected', label: 'Reject', destructive: true },
        ];

export const productDecisions = (status: string): Decision[] =>
  [
    { value: 'approved', label: 'Approve' },
    { value: 'flagged', label: 'Flag' },
    { value: 'rejected', label: 'Reject', destructive: true },
  ].filter((d) => d.value !== status);

export const customerDecisions = (status: string): Decision[] =>
  status === 'active'
    ? [
        { value: 'suspended', label: 'Suspend', destructive: true },
        { value: 'locked', label: 'Lock', destructive: true },
      ]
    : [{ value: 'active', label: 'Reactivate' }];
