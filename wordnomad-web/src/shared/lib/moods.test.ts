import { describe, expect, it } from 'vitest';
import { applyMood, holidayOn, moodFor, palettesFor, partOfDay, resolveTheme } from './moods';

const at = (month: number, day: number, hour: number) => new Date(2026, month - 1, day, hour, 0);

describe('moods', () => {
  it('splits the day into morning, afternoon, evening and night', () => {
    expect(partOfDay(at(10, 27, 8))).toBe('morning');
    expect(partOfDay(at(10, 27, 14))).toBe('afternoon');
    expect(partOfDay(at(10, 27, 19))).toBe('evening');
    expect(partOfDay(at(10, 27, 23))).toBe('night');
    expect(partOfDay(at(10, 27, 3))).toBe('night');
  });

  it('goes dark on auto when the computer is dark or it is night; a choice wins', () => {
    expect(resolveTheme('auto', 'evening', false)).toBe('light');
    expect(resolveTheme('auto', 'night', false)).toBe('dark');
    expect(resolveTheme('auto', 'morning', true)).toBe('dark');
    expect(resolveTheme('light', 'night', true)).toBe('light');
    expect(resolveTheme('dark', 'morning', false)).toBe('dark');
  });

  it("finds the course's holiday: Koningsdag and Sinterklaas for Dutch, none for Arabic on those days", () => {
    expect(holidayOn(at(4, 27, 12), 'nl-NL')?.id).toBe('koningsdag');
    expect(holidayOn(at(12, 5, 20), 'nl-NL')?.id).toBe('sinterklaas');
    expect(holidayOn(at(4, 27, 12), 'ar-SA')).toBeNull();
    expect(holidayOn(at(10, 27, 12), 'nl-NL')).toBeNull();
  });

  it('finds Ramadan by the Islamic calendar', () => {
    // 1 Ramadan 1448 AH falls in February 2027.
    expect(holidayOn(new Date(2027, 1, 20, 20), 'ar-SA')?.id).toBe('ramadan');
    expect(holidayOn(new Date(2027, 1, 20, 20), 'nl-NL')).toBeNull();
  });

  it("uses a holiday's palette, then the course's aurora, then the time of day's", () => {
    const kings = moodFor({ now: at(4, 27, 12), course: 'nl-NL', choice: 'auto', systemDark: false });
    expect(kings.holiday?.id).toBe('koningsdag');
    expect(kings.palette.aurora1).toBe('#ffa04f');

    const dutch = moodFor({ now: at(10, 27, 19), course: 'nl-NL', choice: 'auto', systemDark: false });
    const arabic = moodFor({ now: at(10, 27, 19), course: 'ar-SA', choice: 'auto', systemDark: false });
    expect(arabic.palette.ground).toBe(dutch.palette.ground);
    expect(arabic.palette.aurora1).not.toBe(dutch.palette.aurora1);
  });

  it('writes the mood onto <html>', () => {
    const root = document.createElement('html');
    applyMood(moodFor({ now: at(10, 27, 23), course: 'nl-NL', choice: 'auto', systemDark: false }), root);
    expect(root.dataset.theme).toBe('dark');
    expect(root.dataset.mood).toBe('night');
    expect(root.style.getPropertyValue('--ground')).toBe('#0b0e14');
  });
});

describe('palettes', () => {
  const evening = new Date(2026, 9, 27, 19, 0);

  it("offers a course its own palettes and the ones for every course", () => {
    expect(palettesFor('nl-NL').map((x) => x.id)).toEqual(['delft', 'tulip', 'polder', 'noordzee', 'lavender', 'graphite']);
    expect(palettesFor('ar-SA').map((x) => x.id)).toEqual(['dusk', 'oasis', 'nile', 'souq', 'lavender', 'graphite']);
  });

  it('uses a picked palette in its light or dark form; one from another course is ignored', () => {
    const tulip = moodFor({ now: evening, course: 'nl-NL', choice: 'dark', systemDark: false, palette: 'tulip' });
    expect(tulip.picked?.id).toBe('tulip');
    expect(tulip.palette.ground).toBe('#120b0e');
    expect(moodFor({ now: evening, course: 'ar-SA', choice: 'light', systemDark: false, palette: 'tulip' }).picked).toBeNull();
  });

  it("lets the course's holiday win over a picked palette", () => {
    const kingsDay = moodFor({ now: new Date(2026, 3, 27, 12), course: 'nl-NL', choice: 'light', systemDark: false, palette: 'delft' });
    expect(kingsDay.holiday?.id).toBe('koningsdag');
    expect(kingsDay.picked).toBeNull();
  });
});
