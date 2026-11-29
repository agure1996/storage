/** A goal for today. Like the session plan, it carries facts only; the UI words them. */
export type Goal =
  | { id: 'answers'; progress: number; complete: boolean; xp: number; done: number; target: number }
  | { id: 'fading'; progress: number; complete: boolean; xp: number; fading: number }
  | { id: 'listen'; progress: number; complete: boolean; xp: number };

interface GoalInput {
  answersToday: number;
  fadingWords: number;
  listenedToday: boolean;
}

export const ANSWER_TARGET = 30;

/** Today's goals, worked out from real activity. Claiming XP is a local reward only (nothing is stored on the server). */
export function todaysGoals({ answersToday, fadingWords, listenedToday }: GoalInput): Goal[] {
  return [
    {
      id: 'answers',
      progress: Math.min(1, answersToday / ANSWER_TARGET),
      done: Math.min(answersToday, ANSWER_TARGET),
      target: ANSWER_TARGET,
      complete: answersToday >= ANSWER_TARGET,
      xp: 50,
    },
    { id: 'fading', progress: fadingWords === 0 ? 1 : 0, fading: fadingWords, complete: fadingWords === 0, xp: 60 },
    { id: 'listen', progress: listenedToday ? 1 : 0, complete: listenedToday, xp: 40 },
  ];
}
