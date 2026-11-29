import { describe, expect, it } from 'vitest';
import { todaysGoals } from './goals';

describe('todaysGoals', () => {
  it('tracks answers toward 30 and caps the bar at full', () => {
    const [answers] = todaysGoals({ answersToday: 45, fadingWords: 3, listenedToday: false });

    expect(answers).toMatchObject({ complete: true, progress: 1, done: 30, target: 30 });
  });

  it('fading goal completes only when nothing is fading', () => {
    expect(todaysGoals({ answersToday: 0, fadingWords: 2, listenedToday: false })[1]).toMatchObject({ complete: false, fading: 2 });
    expect(todaysGoals({ answersToday: 0, fadingWords: 0, listenedToday: false })[1]).toMatchObject({ complete: true, fading: 0 });
  });
});
