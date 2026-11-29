/** RFC 9457 problem details, the error body the backend always sends. */
export interface ProblemDetail {
  title?: string;
  detail?: string;
  status?: number;
  /** On Claude errors: why it failed (see the contract's ProblemDetail.reason). */
  reason?: string;
  /** On Claude errors: Anthropic's own message, when it sent one. */
  upstreamMessage?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetail;

  constructor(status: number, problem: ProblemDetail) {
    super(problem.detail ?? `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }
}

/**
 * What kind of failure an error is, plus anything the server said about it.
 * The UI (ErrorState) turns the kind into a title and a next step in the interface language;
 * the server's own title and detail are shown when it sent them.
 */
export interface ErrorDescription {
  kind: 'notFound' | 'serverDown' | 'unreachable' | 'refused' | 'unexpected';
  title?: string;
  detail?: string;
}

export function describeError(error: unknown): ErrorDescription {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return { kind: 'notFound', detail: error.problem.detail };
    }
    if (error.status >= 500 || error.status === 0) {
      return { kind: 'serverDown' };
    }
    return { kind: 'refused', title: error.problem.title, detail: error.problem.detail ?? error.message };
  }
  if (error instanceof TypeError) {
    // fetch() throws TypeError when the server cannot be reached at all.
    return { kind: 'unreachable' };
  }
  return { kind: 'unexpected', detail: error instanceof Error ? error.message : String(error) };
}

/** True when the server said "not found": e.g. course material a language pair doesn't have (yet). */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
