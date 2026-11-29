import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/api/errors';
import { retryOnce } from './queryClient';

describe('retryOnce', () => {
  it('retries a server or network failure once, and never a 4xx answer', () => {
    expect(retryOnce(0, new ApiError(503, {}))).toBe(true);
    expect(retryOnce(0, new TypeError('Failed to fetch'))).toBe(true);
    expect(retryOnce(1, new ApiError(503, {}))).toBe(false);
    expect(retryOnce(0, new ApiError(404, {}))).toBe(false);
  });
});
