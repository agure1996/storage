import { describe, expect, it } from 'vitest';
import { averageScore, MAX_MESSAGES, mistakeCount, startConversation, withError, withMarking, withMessage, yourMessages, type Feedback } from './conversation';
import { cafe } from './testData';

const feedback = (score: number, types: string[] = []): Feedback => ({
  score,
  verdict: 'ok',
  corrected: 'x',
  natural: 'x',
  issues: types.map((type) => ({ type, wrong: 'a', right: 'b', why: 'c' })),
  good: '',
});
const reply = { nl: 'Prima!', en: 'Great!' };

describe('conversation', () => {
  it('starts with the partner’s opening line', () => {
    const c = startConversation(cafe, 'A1', 'voice', 1000);
    expect(c).toMatchObject({ id: 'c1000', scene: 'cafe', mode: 'voice', ended: false, costUsd: 0 });
    expect(c.turns).toEqual([{ role: 'them', nl: cafe.openingLine, en: cafe.openingTranslation }]);
  });

  it('marking adds the feedback, the tally, the reply and the cost', () => {
    let c = withMessage(startConversation(cafe, 'A1', 'type', 1), 'ik wil koffie', false, null);
    c = withMarking(c, 1, feedback(3, ['verb', 'verb', 'capital']), reply, false, 0.002);

    expect(c.turns[1]).toMatchObject({ role: 'you', fb: { score: 3 } });
    expect(c.turns[2]).toEqual({ role: 'them', ...reply });
    expect(c.tally).toEqual({ verb: 2, capital: 1 });
    expect(mistakeCount(c)).toBe(3);
    expect(c.costUsd).toBeCloseTo(0.002);
    expect(c.ended).toBe(false);
  });

  it('a marking replaces an earlier error, and the last message ends it', () => {
    let c = startConversation(cafe, 'A1', 'type', 1);
    for (let i = 0; i < MAX_MESSAGES; i++) {
      c = withMessage(c, 'Hallo', false, null);
      const index = c.turns.length - 1;
      if (i === 0) {
        c = withError(c, index, 'upstream');
        expect(c.turns[index]).toMatchObject({ error: 'upstream' });
      }
      c = withMarking(c, index, feedback(i === 0 ? 0 : 4), reply, false, 0);
      expect(c.turns[index]).not.toHaveProperty('error');
    }
    expect(yourMessages(c)).toBe(MAX_MESSAGES);
    expect(c.ended).toBe(true);
    expect(averageScore(c)).toBe(4); // the English message (score 0) doesn't count
  });
});
