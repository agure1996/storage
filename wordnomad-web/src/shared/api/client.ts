import createClient from 'openapi-fetch';
import { ApiError, type ProblemDetail } from './errors';
import type { components, paths } from './schema';

/**
 * Typed client for wordnomad-api. Paths, parameters and response shapes come from
 * src/api/schema.d.ts, which is generated from the backend's OpenAPI contract
 * (npm run api:generate). If the contract changes, regenerate and the compiler shows what broke.
 *
 * Calls go to /api/... on the page's own origin; in development Vite forwards them to the server.
 * The origin is spelled out (not a relative URL) so the same code also works under Node in tests.
 */
export const api = createClient<paths>({
  baseUrl: window.location.origin,
  // Look fetch up on every call (not once at start-up), so test tools that replace fetch are always used.
  fetch: (request) => globalThis.fetch(request),
});

export type Schemas = components['schemas'];

/** Returns the data of a successful call, or throws an ApiError carrying the server's problem details. */
export async function unwrap<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await call;
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status, (error ?? {}) as ProblemDetail);
  }
  return data;
}
