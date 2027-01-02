'use client';

import * as React from 'react';
import { buildApiHeaders } from '@/lib/http/csrf';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fields: Record<string, string> = {}
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResult<T> {
  data: T;
  meta?: PageMeta;
}

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

function toFieldErrors(details: unknown): Record<string, string> {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(details as Record<string, unknown>)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === 'string') out[key] = first;
  }
  return out;
}

/** Same-origin API call: sends cookies and CSRF, unwraps the `{ success, data, meta }` envelope. */
export async function apiRequest<T>(url: string, options: ApiOptions = {}): Promise<ApiResult<T>> {
  const { method = 'GET', body, headers } = options;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: method === 'GET' ? headers : buildApiHeaders(headers),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    let message: string = json?.error || `Request failed (HTTP ${res.status}).`;
    if (res.status === 429) {
      const wait = json?.details?.retryAfter ?? res.headers.get('Retry-After');
      message = wait
        ? `Too many requests. Wait ${wait} seconds and try again.`
        : 'Too many requests. Wait a moment and try again.';
    }
    const fields = toFieldErrors(json?.details);
    if (res.status === 400 && Object.keys(fields).length) {
      message = `${message} ${Object.entries(fields)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ')}`;
    }
    throw new ApiError(message, res.status, json?.code, fields);
  }

  // A few endpoints (AI) answer with the payload itself, without the envelope.
  if (json && typeof json === 'object' && 'data' in json) {
    return { data: json.data as T, meta: json.meta as PageMeta | undefined };
  }
  return { data: json as T };
}

export async function api<T>(url: string, options?: ApiOptions): Promise<T> {
  return (await apiRequest<T>(url, options)).data;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export interface Query<T> {
  data: T | undefined;
  meta: PageMeta | undefined;
  error: ApiError | undefined;
  /** True until the first answer for the current URL. */
  loading: boolean;
  reload: () => Promise<void>;
}

interface State<T> {
  url: string | null;
  data?: T;
  meta?: PageMeta;
  error?: ApiError;
}

/** GET a URL and keep the answer. Pass null to wait. */
export function useApi<T>(url: string | null): Query<T> {
  const [state, setState] = React.useState<State<T>>({ url: null });
  const latest = React.useRef(0);

  const load = React.useCallback(async () => {
    if (!url) return;
    const ticket = ++latest.current;
    try {
      const result = await apiRequest<T>(url);
      if (ticket === latest.current) setState({ url, data: result.data, meta: result.meta });
    } catch (error) {
      if (ticket === latest.current) {
        setState({
          url,
          error: error instanceof ApiError ? error : new ApiError(errorMessage(error), 0),
        });
      }
    }
  }, [url]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const current = state.url === url;
  return {
    data: current ? state.data : undefined,
    meta: current ? state.meta : undefined,
    error: current ? state.error : undefined,
    loading: Boolean(url) && !current,
    reload: load,
  };
}
