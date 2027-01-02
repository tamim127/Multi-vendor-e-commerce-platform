import { vi } from 'vitest';

/** Stubs `fetch` with API envelopes, matched by the longest URL path given. */
export function mockApi(routes: Record<string, unknown>): void {
  // jsdom has no ResizeObserver; Radix switches and dialogs need one.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input).split('?')[0] ?? '';
      const found = Object.prototype.hasOwnProperty.call(routes, path);
      return new Response(
        JSON.stringify(
          found ? { success: true, data: routes[path] } : { success: false, error: 'Not found' }
        ),
        { status: found ? 200 : 404 }
      );
    })
  );
}
