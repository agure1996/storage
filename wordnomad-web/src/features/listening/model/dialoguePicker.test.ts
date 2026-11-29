import { describe, expect, it } from 'vitest';
import type { Schemas } from '@/shared/api/client';
import { heardCount, levelForMilestone, pickDialogue, resolveLevel } from './dialoguePicker';

const dialogue = (id: string, level: Schemas['Dialogue']['level']): Schemas['Dialogue'] => ({
  id,
  level,
  title: id,
  translation: id,
  speakers: [
    { name: 'Lisa', voice: 'FEMALE' },
    { name: 'Tom', voice: 'MALE' },
  ],
  lines: [],
  questions: [],
});
const all = [dialogue('a', 'A1'), dialogue('b', 'A1'), dialogue('c', 'A1'), dialogue('d', 'A1'), dialogue('z', 'A0')];
const first = () => 0;

describe('levelForMilestone', () => {
  it('listens a step ahead at the end of A1, and falls back to A1', () => {
    expect(levelForMilestone('A0')).toBe('A0');
    expect(levelForMilestone('A1.2')).toBe('A1');
    expect(levelForMilestone('A1')).toBe('A2');
    expect(levelForMilestone(undefined)).toBe('A1');
    expect(resolveLevel('A0', 'A2')).toBe('A0');
    expect(resolveLevel('auto', 'A2.1')).toBe('A2');
  });
});

describe('pickDialogue', () => {
  it('prefers one you have not heard, never the current one', () => {
    expect(pickDialogue(all, 'A1', { a: 1, b: 2 }, 'c', first)?.id).toBe('d');
  });

  it('when all are heard, picks from the half heard longest ago', () => {
    const seen = { a: 40, b: 10, c: 30, d: 20 };
    const picked = new Set([0, 0.5, 0.99].map((r) => pickDialogue(all, 'A1', seen, null, () => r)?.id));
    expect(picked).toEqual(new Set(['b', 'd']));
  });

  it('gives the only dialogue again, and null for an empty level', () => {
    expect(pickDialogue(all, 'A0', { z: 1 }, 'z', first)?.id).toBe('z');
    expect(pickDialogue(all, 'A2', {}, null, first)).toBeNull();
  });
});

describe('heardCount', () => {
  it('counts finished dialogues of one level', () => {
    expect(heardCount(all, 'A1', { a: 1, z: 1 })).toEqual({ heard: 1, total: 4 });
  });
});
