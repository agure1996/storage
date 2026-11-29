import type { Schemas } from '@/shared/api/client';
import type { Scene, TalkStyle } from './conversation';

export type SpeechProfile = Schemas['SpeechProfile'];

/**
 * The scenes on offer with a speaking style: those set where its dialect is spoken (Cairo for Egyptian, the Gulf for
 * Khaleeji) and those that fit anywhere. The standard language (no dialect) gets every scene.
 */
export function scenesFor(scenes: Scene[], style: TalkStyle): Scene[] {
  if (!style.dialect) return scenes;
  const fitting = scenes.filter((scene) => !scene.dialect || scene.dialect === style.dialect);
  return fitting.length ? fitting : scenes;
}

/** The speech profile for a dialect, if there is one. */
export function profileFor(profiles: SpeechProfile[] | undefined, dialect: string | null | undefined): SpeechProfile | undefined {
  return dialect ? profiles?.find((p) => p.dialect === dialect) : undefined;
}
