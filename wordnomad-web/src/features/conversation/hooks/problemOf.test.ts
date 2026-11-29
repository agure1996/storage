import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/api/errors';
import { CutOffReplyError, GarbledReplyError } from '../model/claudeReply';
import { problemOf } from './useConversation';

describe('problemOf', () => {
  it('uses the reason the server gives, so a 429 budget and a 429 rate limit read differently', () => {
    expect(problemOf(new ApiError(429, { reason: 'budgetUsed' }))).toBe('budgetUsed');
    expect(problemOf(new ApiError(429, { reason: 'rateLimited' }))).toBe('rateLimited');
    expect(problemOf(new ApiError(502, { reason: 'noCredit' }))).toBe('noCredit');
    expect(problemOf(new ApiError(502, { reason: 'overloaded' }))).toBe('overloaded');
  });

  it('falls back on the status for an older server or an unknown reason', () => {
    expect(problemOf(new ApiError(502, {}))).toBe('upstream');
    expect(problemOf(new ApiError(502, { reason: 'somethingNew' }))).toBe('upstream');
    expect(problemOf(new ApiError(503, {}))).toBe('notConfigured');
    expect(problemOf(new ApiError(429, {}))).toBe('rateLimited');
  });

  it('tells a cut-off answer from a garbled one', () => {
    expect(problemOf(new CutOffReplyError())).toBe('cutOff');
    expect(problemOf(new GarbledReplyError())).toBe('garbled');
  });
});
