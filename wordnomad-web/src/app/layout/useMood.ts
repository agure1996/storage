import { useEffect, useState, useSyncExternalStore } from 'react';
import { appearance, systemPrefersDark } from '@/shared/lib/appearance';
import { applyMood, moodFor, type Mood } from '@/shared/lib/moods';

const RECHECK_MS = 5 * 60_000;

/**
 * Keeps <html> in the right mood for this course: worked out now, again every five minutes (evening becomes night),
 * when the computer switches between light and dark, and when the theme is changed in Settings.
 */
export function useMood(course: string, nowOverride?: Date): Mood {
  const choice = useSyncExternalStore(appearance.subscribe, () => appearance.get().theme);
  const palette = useSyncExternalStore(appearance.subscribe, () => appearance.get().palette);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), RECHECK_MS);
    const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const onChange = () => setTick((n) => n + 1);
    media?.addEventListener?.('change', onChange);
    return () => {
      window.clearInterval(timer);
      media?.removeEventListener?.('change', onChange);
    };
  }, []);

  const now = nowOverride ?? new Date();
  const mood = moodFor({ now, course, choice, systemDark: systemPrefersDark(), palette });
  const key = `${mood.theme}|${mood.part}|${mood.holiday?.id ?? ''}|${mood.picked?.id ?? ''}|${course}|${tick}`;
  useEffect(() => {
    applyMood(mood);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key holds everything the mood depends on
  }, [key]);
  return mood;
}
