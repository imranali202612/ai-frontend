/**
 * `fetch()` with an abort-based timeout.
 *
 * Client-side data calls (e.g. the RDS-backed audience endpoints) can hang
 * when the backend is slow or unreachable, leaving the UI on an endless
 * spinner. Wrapping the call so it aborts after `ms` lets the caller show a
 * clean "couldn't load — retry" state instead. The abort surfaces as a
 * rejected promise (AbortError), so existing `.catch`/try-catch paths handle
 * it the same way as any other failure.
 */
export async function fetchWithTimeout(
  input: string,
  init: RequestInit = {},
  ms = 10000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
