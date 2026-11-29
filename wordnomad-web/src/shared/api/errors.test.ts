import { describe, expect, it } from 'vitest';
import { ApiError, describeError } from './errors';

describe('describeError', () => {
  it('says the server cannot be reached when fetch itself fails', () => {
    expect(describeError(new TypeError('Failed to fetch'))).toEqual({ kind: 'unreachable' });
  });

  it('treats 5xx as the server being down', () => {
    expect(describeError(new ApiError(503, {}))).toEqual({ kind: 'serverDown' });
  });

  it("passes on the server's own explanation for a refused request", () => {
    const error = new ApiError(400, { title: 'Bad Request', detail: "'x' is not a setting that can be stored." });

    expect(describeError(error)).toEqual({ kind: 'refused', title: 'Bad Request', detail: "'x' is not a setting that can be stored." });
  });
});
