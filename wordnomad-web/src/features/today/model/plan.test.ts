import { describe, expect, it } from 'vitest';
import { progress, words } from '@/test/fixtures';
import { planSession, totalMinutes } from './plan';

describe('planSession', () => {
  it('puts fading words first, weakest first, naming three', () => {
    const [first] = planSession({ words, progress, listenedToday: false });

    expect(first).toMatchObject({ kind: 'rescue', count: 4, named: ['eigenlijk', 'misschien', 'de rekening'], rest: 1 });
  });

  it('counts every fading word from the stats, while naming the weakest from the list', () => {
    const [first] = planSession({ words, progress, listenedToday: false, fadingCount: 12 });

    expect(first).toMatchObject({ kind: 'rescue', count: 12, named: ['eigenlijk', 'misschien', 'de rekening'], rest: 9, minutes: 9 });
  });

  it('adds the skill the next milestone is waiting on', () => {
    const tasks = planSession({ words, progress, listenedToday: false });

    expect(tasks.find((t) => t.kind === 'skill')).toMatchObject({ label: 'Dictation words at 70%', value: '64% over 31 answers', nextLevel: 'A1.2' });
  });

  it('skips listening once a dialogue was heard today', () => {
    const tasks = planSession({ words, progress, listenedToday: true });

    expect(tasks.map((t) => t.id)).not.toContain('listen');
  });

  it('suggests new words only when nothing is fading', () => {
    const fresh = words.filter((w) => w.band !== 'FADING');

    expect(planSession({ words: fresh, progress, listenedToday: true }).map((t) => t.id)).toEqual(['new-words', 'skill-Dictation words at 70%']);
  });

  it('adds up the minutes', () => {
    expect(totalMinutes(planSession({ words, progress, listenedToday: false }))).toBe(3 + 10 + 6);
  });
});
