import type { Schemas } from '@/shared/api/client';
import type { Random } from '@/shared/lib/random';

export type Dialogue = Schemas['Dialogue'];
export type DialogueLevel = Dialogue['level'];
/** Which dialogue level to show: a fixed one, or "auto" (follows your milestone on the Today page). */
export type LevelChoice = DialogueLevel | 'auto';
/** Dialogue id → when you finished its questions (epoch ms). */
export type SeenDialogues = Record<string, number>;

export const LEVELS: DialogueLevel[] = ['A0', 'A1', 'A2'];

/**
 * Which dialogues suit your milestone. Dialogues are a step ahead of the milestone name on purpose:
 * at A1 (the last A1 step) you are ready for A2 listening.
 */
const LEVEL_FOR_MILESTONE: Record<string, DialogueLevel> = { A0: 'A0', 'A1.1': 'A1', 'A1.2': 'A1', A1: 'A2', 'A2.1': 'A2', A2: 'A2' };

export function levelForMilestone(milestone: string | undefined): DialogueLevel {
  return (milestone && LEVEL_FOR_MILESTONE[milestone]) || 'A1';
}

export function resolveLevel(choice: LevelChoice, milestone: string | undefined): DialogueLevel {
  return choice === 'auto' ? levelForMilestone(milestone) : choice;
}

/** How many dialogues of a level you have finished, out of how many there are. */
export function heardCount(dialogues: Dialogue[], level: DialogueLevel, seen: SeenDialogues): { heard: number; total: number } {
  const pool = dialogues.filter((d) => d.level === level);
  return { heard: pool.filter((d) => seen[d.id]).length, total: pool.length };
}

/**
 * The next dialogue at a level: one you haven't heard if there is one, otherwise one of the half you heard
 * longest ago. Never the one on screen, unless it is the only one.
 */
export function pickDialogue(dialogues: Dialogue[], level: DialogueLevel, seen: SeenDialogues, currentId: string | null, random: Random = Math.random): Dialogue | null {
  const pool = dialogues.filter((d) => d.level === level);
  if (!pool.length) return null;
  const others = pool.filter((d) => d.id !== currentId);
  const unheard = others.filter((d) => !seen[d.id]);
  const candidates = unheard.length
    ? unheard
    : others.sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0)).slice(0, Math.max(1, Math.ceil(pool.length / 2)));
  return candidates[Math.floor(random() * candidates.length)] ?? pool[0] ?? null;
}
