'use client';

import * as React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { buildApiHeaders } from '@/lib/http/csrf';

export interface PublicFormField {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'url' | 'textarea';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  defaultValue?: string;
}

export interface ApiFailure {
  message: string;
  fields: Record<string, string>;
}

/** Calls a JSON endpoint and turns its error envelope into something a form can show. */
export async function postJson<T>(url: string, body: unknown, method = 'POST'): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: buildApiHeaders(),
      body: JSON.stringify(body),
    });
  } catch {
    throw { message: 'Network error. Check your connection and try again.', fields: {} } satisfies ApiFailure;
  }
  const json = await res.json().catch(() => null);
  if (res.ok && json?.success) return json.data as T;

  const fields: Record<string, string> = {};
  if (res.status === 400 && json?.details && typeof json.details === 'object') {
    for (const [key, value] of Object.entries(json.details)) {
      fields[key] = Array.isArray(value) ? String(value[0]) : String(value);
    }
  }
  const message =
    res.status === 429
      ? `Too many attempts. Try again in ${json?.details?.retryAfter ?? 60} seconds.`
      : (json?.error ?? `Request failed (HTTP ${res.status}).`);
  throw { message, fields } satisfies ApiFailure;
}

export const inputClass =
  'w-full rounded-xl border border-border-default bg-surface px-3.5 py-2.5 text-sm text-fg-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30';

export function PublicForm<T>({
  endpoint,
  fields,
  submitLabel,
  success,
}: {
  endpoint: string;
  fields: PublicFormField[];
  submitLabel: string;
  success: (data: T) => string;
}): React.JSX.Element {
  const [busy, setBusy] = React.useState(false);
  const [failure, setFailure] = React.useState<ApiFailure | null>(null);
  const [done, setDone] = React.useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const entries = [...new FormData(event.currentTarget).entries()]
      .map(([k, v]) => [k, String(v).trim()])
      .filter(([, v]) => v !== '');
    setBusy(true);
    setFailure(null);
    try {
      setDone(success(await postJson<T>(endpoint, Object.fromEntries(entries))));
    } catch (error) {
      setFailure(error as ApiFailure);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div role="status" className="surface-card flex items-start gap-3 p-6">
        <CheckCircle2 className="size-6 shrink-0 text-success" />
        <div className="space-y-3">
          <p className="text-sm text-fg-primary">{done}</p>
          <Button variant="secondary" size="sm" onClick={() => setDone(null)}>Send another</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="surface-card space-y-4 p-6">
      {fields.map((f) => (
        <label key={f.name} className="block space-y-1.5">
          <span className="text-xs font-semibold text-fg-primary">
            {f.label}
            {f.required ? ' *' : ''}
          </span>
          {f.type === 'textarea' ? (
            <textarea name={f.name} rows={6} required={f.required} minLength={f.minLength} maxLength={f.maxLength} className={inputClass} />
          ) : (
            <input name={f.name} type={f.type ?? 'text'} required={f.required} minLength={f.minLength} maxLength={f.maxLength} defaultValue={f.defaultValue} className={inputClass} />
          )}
          {failure?.fields[f.name] && <span className="block text-xs text-destructive">{failure.fields[f.name]}</span>}
        </label>
      ))}
      {failure && <p role="alert" className="text-sm text-destructive">{failure.message}</p>}
      <Button type="submit" disabled={busy}>{busy ? 'Sending...' : submitLabel}</Button>
    </form>
  );
}
