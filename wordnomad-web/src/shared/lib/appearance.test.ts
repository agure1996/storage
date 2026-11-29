import { afterEach, describe, expect, it } from 'vitest';
import { appearance, applyAppearance } from './appearance';

describe('appearance', () => {
  afterEach(() => {
    localStorage.clear();
    applyAppearance();
  });

  it('starts on auto, full glass, time-of-day colours and the soft photo look, and remembers a change in this browser', () => {
    applyAppearance();
    expect(appearance.get()).toEqual({ theme: 'auto', size: 1, glass: 'full', palette: 'auto', look: 'soft' });

    appearance.set({ theme: 'dark', size: 1.25, glass: 'reduced', palette: 'tulip', look: 'faded' });
    expect(document.documentElement.style.zoom).toBe('1.25');
    expect(document.documentElement.dataset.glass).toBe('solid');

    applyAppearance();
    expect(appearance.get()).toEqual({ theme: 'dark', size: 1.25, glass: 'reduced', palette: 'tulip', look: 'faded' });
  });

  it('ignores a theme it does not know', () => {
    localStorage.setItem('wordnomad.theme', 'neon');
    applyAppearance();
    expect(appearance.get().theme).toBe('auto');
  });

  it('draws the first mood before the course is known: light on an afternoon, dark when chosen', () => {
    applyAppearance(new Date(2026, 9, 27, 14, 0));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.dataset.mood).toBe('afternoon');

    appearance.set({ theme: 'dark' });
    applyAppearance(new Date(2026, 9, 27, 14, 0));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
