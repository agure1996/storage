import type { Schemas } from '@/shared/api/client';
import { paths } from '@/shared/config/paths';

/**
 * One step of tonight's session. The model says *what* to do (kind + facts); the UI turns it into words,
 * so this file has no English in it and works for every interface language.
 */
export type SessionTask =
  | { id: 'fading'; kind: 'rescue'; minutes: number; href: string; count: number; named: string[]; rest: number }
  | { id: string; kind: 'skill'; minutes: number; href: string; label: string; value: string; nextLevel: string | null }
  | { id: 'new-words'; kind: 'new-words'; minutes: number; href: string; value: string; nextLevel: string | null }
  | { id: 'listen'; kind: 'listen'; minutes: number; href: string };

interface PlanInput {
  words: Schemas['Word'][];
  progress: Schemas['Progress'];
  listenedToday: boolean;
  /**
   * How many words are fading, from the word stats. The screen shows this number in several places, so it is one
   * value: the word list only names which ones. Defaults to the fading words in the list.
   */
  fadingCount?: number;
}

/** Requirement labels from the server that name a practice skill (the rest are about word counts). */
const SKILL = /^(Dictation|Comprehension|Speaking|Listening)\b/;

/**
 * Builds tonight's session from real progress: fading words first (they are about to be lost),
 * then whatever skill the next milestone is waiting on, then a dialogue if none was heard today.
 */
export function planSession({ words, progress, listenedToday, fadingCount }: PlanInput): SessionTask[] {
  const tasks: SessionTask[] = [];

  const fading = words.filter((w) => w.band === 'FADING').sort((a, b) => a.currentScore - b.currentScore);
  const fadingTotal = Math.max(fadingCount ?? 0, fading.length);
  if (fadingTotal > 0) {
    const named = fading.slice(0, 3).map((w) => w.text);
    tasks.push({
      id: 'fading',
      kind: 'rescue',
      count: fadingTotal,
      named,
      rest: fadingTotal - named.length,
      minutes: Math.max(3, Math.ceil(fadingTotal * 0.7)),
      href: paths.words,
    });
  }

  for (const requirement of progress.nextRequirements) {
    if (requirement.met) {
      continue;
    }
    if (SKILL.test(requirement.label)) {
      tasks.push({
        id: `skill-${requirement.label}`,
        kind: 'skill',
        label: requirement.label,
        value: requirement.value,
        nextLevel: progress.nextLevel ?? null,
        minutes: 10,
        href: paths.practice,
      });
    } else if (fadingTotal === 0) {
      tasks.push({
        id: 'new-words',
        kind: 'new-words',
        value: requirement.value,
        nextLevel: progress.nextLevel ?? null,
        minutes: 8,
        href: paths.words,
      });
    }
  }

  if (!listenedToday) {
    tasks.push({ id: 'listen', kind: 'listen', minutes: 6, href: paths.listening });
  }
  return tasks;
}

export function totalMinutes(tasks: SessionTask[]): number {
  return tasks.reduce((sum, t) => sum + t.minutes, 0);
}
