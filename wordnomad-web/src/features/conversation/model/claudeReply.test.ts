import { describe, expect, it, vi } from 'vitest';
import { CutOffReplyError, GarbledReplyError, parseJsonReply, readReply, retryIfGarbled, toMarking, toReview } from './claudeReply';

describe('parseJsonReply', () => {
  it('finds the JSON even with words around it', () => {
    expect(parseJsonReply('Sure! {"a":1} Hope that helps.')).toEqual({ a: 1 });
  });

  it('repairs the near-misses the cheaper model makes: an unescaped quote in Arabic, missing closing braces', () => {
    expect(parseJsonReply('{"why":"قل "أبي" بوضوح","ok":true}')).toEqual({ why: 'قل "أبي" بوضوح', ok: true });
    expect(parseJsonReply('{"reply":{"nl":"زين","en":"ok"')).toEqual({ reply: { nl: 'زين', en: 'ok' } });
  });

  it('throws GarbledReplyError when there is no JSON at all', () => {
    expect(() => parseJsonReply('no json')).toThrow(GarbledReplyError);
    expect(() => toMarking(parseJsonReply('{broken'))).toThrow(GarbledReplyError);
  });
});

describe('retryIfGarbled', () => {
  it('asks once more after a garbled answer, but not after any other failure', async () => {
    const garbledThenFine = vi.fn().mockRejectedValueOnce(new GarbledReplyError()).mockResolvedValueOnce('fine');
    await expect(retryIfGarbled(garbledThenFine)).resolves.toBe('fine');
    expect(garbledThenFine).toHaveBeenCalledTimes(2);

    const down = vi.fn().mockRejectedValue(new Error('server down'));
    await expect(retryIfGarbled(down)).rejects.toThrow('server down');
    expect(down).toHaveBeenCalledTimes(1);
  });
});

describe('readReply', () => {
  const read = (text: string) => toMarking(parseJsonReply(text));

  it('calls an unreadable answer cut off when Claude stopped at the token limit, so it is not retried', async () => {
    expect(() => readReply({ text: '{"feedback":{"sc', stopReason: 'max_tokens' }, read)).toThrow(CutOffReplyError);
    const cutOff = vi.fn(async () => readReply({ text: '{"feedback":', stopReason: 'max_tokens' }, read));
    await expect(retryIfGarbled(cutOff)).rejects.toThrow(CutOffReplyError);
    expect(cutOff).toHaveBeenCalledTimes(1);
  });

  it('keeps "garbled" for an unreadable answer that ended normally, and uses a cut-off answer that still parses', () => {
    expect(() => readReply({ text: 'no json', stopReason: 'end_turn' }, read)).toThrow(GarbledReplyError);
    const nearlyDone = '{"feedback":{"score":4,"verdict":"Good"},"reply":{"nl":"Prima","en":"Great"}';
    expect(readReply({ text: nearlyDone, stopReason: 'max_tokens' }, read).reply.nl).toBe('Prima');
  });
});

describe('toMarking', () => {
  it('clamps the score, keeps five issues and lower-cases their types', () => {
    const issues = Array.from({ length: 7 }, () => ({ type: 'Verb', wrong: 'heeft', right: 'heb', why: 'ik → heb' }));
    const m = toMarking({ feedback: { score: 9, verdict: 'Fine', issues }, reply: { nl: 'Prima', en: 'Great' }, ended: true });
    expect(m.feedback.score).toBe(5);
    expect(m.feedback.issues).toHaveLength(5);
    expect(m.feedback.issues[0]?.type).toBe('verb');
    expect(m.feedback.corrected).toBe('');
    expect(m.ended).toBe(true);
  });

  it('needs feedback and a reply', () => {
    expect(() => toMarking({ feedback: {} })).toThrow(GarbledReplyError);
  });
});

describe('toReview', () => {
  it('fills missing lists with empty ones', () => {
    expect(toReview({ headline: 'Good start', goalMet: true })).toEqual({ headline: 'Good start', summary: '', goalMet: true, level: '', strengths: [], patterns: [] });
  });
});

describe('a renamed reply key', () => {
  it('finds the partner\'s line when the model calls it "ar" instead of "nl"', () => {
    const m = toMarking({ feedback: { score: 5, issues: [] }, reply: { ar: 'زين! وش تبي تشرب؟', en: 'Great! What would you like?' } });
    expect(m.reply).toEqual({ nl: 'زين! وش تبي تشرب؟', en: 'Great! What would you like?' });
  });

  it('still refuses a reply with only English in it', () => {
    expect(() => toMarking({ feedback: { score: 5 }, reply: { en: 'Great!' } })).toThrow(GarbledReplyError);
  });
});
