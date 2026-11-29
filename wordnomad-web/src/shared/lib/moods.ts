/**
 * The mood: what the page behind the glass looks like right now. Four values (the ground, two aurora colours and the
 * colour of the background words) chosen from three things, most specific first:
 *
 * 1. a holiday of the course's country today (Koningsdag for Dutch, Ramadan for Arabic …), from HOLIDAYS below;
 * 2. a palette you picked in Settings → Appearance (PALETTES: Delft blue, tulip … for Dutch; desert dusk, Nile … for
 *    Arabic; lavender and graphite for any course);
 * 3. the course's own aurora (Dutch: blue and peach; Arabic: sand and teal);
 * 4. the time of day: morning, afternoon, evening or night.
 *
 * The theme (light or dark) is decided first: dark when chosen, or on "auto" when the computer is set to dark or it is
 * night. Category colours (fading red, words blue …) are not part of the mood: they mean the same thing in every one.
 *
 * Holidays are data, keyed by the course language's first part, so a new course adds entries here and nothing else.
 * Their greeting is a flavour key (shared/i18n/flavour.ts), shown in the course language with its meaning underneath.
 */
import type { FlavourKey } from '@/shared/i18n';

export type PartOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type ThemeChoice = 'auto' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

export interface Palette {
  ground: string;
  aurora1: string;
  aurora2: string;
  words: string;
}

export interface Holiday {
  id: string;
  greeting: FlavourKey;
  light: Palette;
  dark: Palette;
  /** Words of the day for the background, in the course language. */
  words: string[];
  /** Whether `now` falls on it. */
  on: (now: Date) => boolean;
}

/** A palette you can pick: its light and dark forms. `course` is the course it belongs to, or '*' for any course. */
export interface NamedPalette {
  id: string;
  course: string;
  light: Palette;
  dark: Palette;
}

export interface Mood {
  part: PartOfDay;
  theme: Theme;
  holiday: Holiday | null;
  /** The picked palette in use, or null for the time of day's. */
  picked: NamedPalette | null;
  palette: Palette;
}

/** Morning 05–12, afternoon 12–18, evening 18–22, night 22–05. */
export function partOfDay(now: Date): PartOfDay {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}

const BY_PART: Record<Theme, Record<PartOfDay, Palette>> = {
  light: {
    morning: { ground: '#f3f2ef', aurora1: '#fde0b0', aurora2: '#cfe3f7', words: 'rgba(190, 110, 30, 0.12)' },
    afternoon: { ground: '#eef2f4', aurora1: '#bcd7f3', aurora2: '#cfeadb', words: 'rgba(29, 79, 168, 0.1)' },
    evening: { ground: '#eef1f5', aurora1: '#b9d1f1', aurora2: '#f5d2b6', words: 'rgba(29, 79, 168, 0.12)' },
    night: { ground: '#eceff5', aurora1: '#b3c6ec', aurora2: '#d9c8ee', words: 'rgba(29, 79, 168, 0.12)' },
  },
  dark: {
    morning: { ground: '#0f0e12', aurora1: '#4f3518', aurora2: '#1d3a72', words: 'rgba(255, 200, 150, 0.07)' },
    afternoon: { ground: '#0b0f13', aurora1: '#164a58', aurora2: '#1d3a72', words: 'rgba(150, 210, 230, 0.07)' },
    evening: { ground: '#0b0e14', aurora1: '#1d3a72', aurora2: '#4a2c3c', words: 'rgba(150, 180, 255, 0.08)' },
    night: { ground: '#0b0e14', aurora1: '#1d3a72', aurora2: '#3d2458', words: 'rgba(150, 180, 255, 0.08)' },
  },
};

/** A course's own aurora: replaces the two colour fields and the words' tint, keeps the time of day's ground. */
const COURSE_AURORA: Record<string, Record<Theme, Omit<Palette, 'ground'>>> = {
  ar: {
    light: { aurora1: '#e9cf9c', aurora2: '#a9d2c9', words: 'rgba(150, 100, 20, 0.13)' },
    dark: { aurora1: '#4d3c14', aurora2: '#0f3f3b', words: 'rgba(240, 210, 150, 0.08)' },
  },
};

/** Day and month in the Islamic (Umm al-Qura) calendar, for holidays that move through the solar year. */
function hijri(now: Date): { month: number; day: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' }).formatToParts(now);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    return Number.isFinite(month) && Number.isFinite(day) ? { month, day } : null;
  } catch {
    return null;
  }
}

const onDate = (month: number, day: number) => (now: Date) => now.getMonth() + 1 === month && now.getDate() === day;

export const HOLIDAYS: Record<string, Holiday[]> = {
  nl: [
    {
      id: 'koningsdag',
      greeting: 'holiday.koningsdag',
      on: onDate(4, 27),
      words: ['oranje', 'de vrijmarkt', 'het feest', 'de koning', 'gezellig', 'de boot'],
      light: { ground: '#fff4ea', aurora1: '#ffa04f', aurora2: '#ffd5ab', words: 'rgba(200, 95, 6, 0.16)' },
      dark: { ground: '#120c08', aurora1: '#7a3a08', aurora2: '#4a2a12', words: 'rgba(255, 170, 90, 0.1)' },
    },
    {
      id: 'sinterklaas',
      greeting: 'holiday.sinterklaas',
      on: onDate(12, 5),
      words: ['het cadeautje', 'het gedicht', 'de pepernoten', 'de schoen', 'de surprise'],
      light: { ground: '#f7efee', aurora1: '#e6aba4', aurora2: '#f1d9a8', words: 'rgba(160, 40, 40, 0.12)' },
      dark: { ground: '#110a0b', aurora1: '#5c1a1a', aurora2: '#5a4214', words: 'rgba(255, 190, 170, 0.08)' },
    },
    {
      id: 'oudjaar',
      greeting: 'holiday.oudjaar',
      on: onDate(12, 31),
      words: ['het vuurwerk', 'de oliebollen', 'gelukkig nieuwjaar', 'proost'],
      light: { ground: '#eff0f6', aurora1: '#c3c4f0', aurora2: '#f3dcae', words: 'rgba(60, 50, 140, 0.12)' },
      dark: { ground: '#0a0a12', aurora1: '#2a2470', aurora2: '#5a4214', words: 'rgba(200, 190, 255, 0.08)' },
    },
  ],
  ar: [
    {
      id: 'ramadan',
      greeting: 'holiday.ramadan',
      on: (now) => hijri(now)?.month === 9,
      words: ['رمضان', 'الفطور', 'السحور', 'الهلال', 'الفانوس'],
      light: { ground: '#f3ede2', aurora1: '#e4c58b', aurora2: '#9cc8bf', words: 'rgba(150, 100, 20, 0.15)' },
      dark: { ground: '#0d0b10', aurora1: '#4d3c14', aurora2: '#14325a', words: 'rgba(240, 210, 150, 0.09)' },
    },
    {
      id: 'eid-al-fitr',
      greeting: 'holiday.eid',
      on: (now) => {
        const h = hijri(now);
        return h?.month === 10 && h.day <= 3;
      },
      words: ['العيد', 'عيد مبارك', 'الحلويات', 'العائلة'],
      light: { ground: '#f2f1e8', aurora1: '#e8d08a', aurora2: '#b4d9b0', words: 'rgba(110, 110, 20, 0.14)' },
      dark: { ground: '#0c0d0a', aurora1: '#4d4414', aurora2: '#173d1f', words: 'rgba(230, 220, 150, 0.09)' },
    },
    {
      id: 'eid-al-adha',
      greeting: 'holiday.eid',
      on: (now) => {
        const h = hijri(now);
        return h?.month === 12 && h.day >= 10 && h.day <= 13;
      },
      words: ['العيد', 'عيد مبارك', 'الحج', 'العائلة'],
      light: { ground: '#f2f1e8', aurora1: '#e8d08a', aurora2: '#b4d9b0', words: 'rgba(110, 110, 20, 0.14)' },
      dark: { ground: '#0c0d0a', aurora1: '#4d4414', aurora2: '#173d1f', words: 'rgba(230, 220, 150, 0.09)' },
    },
  ],
};

const base = (code: string) => code.split('-')[0]?.toLowerCase() ?? code;

const p = (ground: string, aurora1: string, aurora2: string, words: string): Palette => ({ ground, aurora1, aurora2, words });

/** Palettes to pick from, per course (keyed by the course language's first part) and for every course ('*'). */
export const PALETTES: NamedPalette[] = [
  { id: 'delft', course: 'nl', light: p('#eef2f8', '#a9c3ef', '#dce6f8', 'rgba(30, 70, 160, 0.12)'), dark: p('#0a0f1a', '#1b3a7a', '#12264d', 'rgba(150, 180, 255, 0.08)') },
  { id: 'tulip', course: 'nl', light: p('#f8f0f1', '#f4a9b8', '#bfe0aa', 'rgba(190, 40, 80, 0.11)'), dark: p('#120b0e', '#6a1a33', '#1f4a22', 'rgba(255, 170, 190, 0.08)') },
  { id: 'polder', course: 'nl', light: p('#eff3ec', '#bfdcae', '#b8d3ec', 'rgba(50, 110, 40, 0.11)'), dark: p('#0b100b', '#1f4a22', '#14325a', 'rgba(180, 230, 170, 0.07)') },
  { id: 'noordzee', course: 'nl', light: p('#edf1f2', '#b5cfd4', '#e6dcc8', 'rgba(40, 90, 110, 0.12)'), dark: p('#0a0f11', '#164a58', '#3a3424', 'rgba(170, 215, 225, 0.07)') },
  { id: 'dusk', course: 'ar', light: p('#f5eee6', '#f0c39a', '#e3b7c4', 'rgba(160, 80, 40, 0.13)'), dark: p('#120c0b', '#6b3416', '#4a2440', 'rgba(255, 190, 150, 0.08)') },
  { id: 'oasis', course: 'ar', light: p('#eef4ef', '#a6d6c4', '#ecd9a2', 'rgba(20, 110, 90, 0.12)'), dark: p('#08110f', '#0f4a3f', '#4d3c14', 'rgba(160, 230, 210, 0.07)') },
  { id: 'nile', course: 'ar', light: p('#edf2f5', '#9fc6dc', '#c9e3b8', 'rgba(20, 90, 130, 0.12)'), dark: p('#08101a', '#134563', '#1d4426', 'rgba(150, 210, 240, 0.07)') },
  { id: 'souq', course: 'ar', light: p('#f6efe8', '#e9a77a', '#d7c27c', 'rgba(150, 60, 20, 0.13)'), dark: p('#110b08', '#6a2c10', '#4d4014', 'rgba(255, 180, 130, 0.08)') },
  { id: 'lavender', course: '*', light: p('#f1eff7', '#c9bdf0', '#f2cfe0', 'rgba(80, 50, 160, 0.11)'), dark: p('#0d0b14', '#3a2a72', '#4a2440', 'rgba(200, 180, 255, 0.08)') },
  { id: 'graphite', course: '*', light: p('#eef0f2', '#cdd3db', '#e2e5e9', 'rgba(40, 50, 60, 0.1)'), dark: p('#0c0d0f', '#2a2f38', '#1d2026', 'rgba(220, 225, 235, 0.06)') },
];

/** The palettes on offer for a course: its own, then the ones for every course. */
export function palettesFor(course: string): NamedPalette[] {
  const b = base(course);
  return [...PALETTES.filter((x) => x.course === b), ...PALETTES.filter((x) => x.course === '*')];
}

/** The course's holiday today, or null. */
export function holidayOn(now: Date, course: string): Holiday | null {
  return HOLIDAYS[base(course)]?.find((h) => h.on(now)) ?? null;
}

export function resolveTheme(choice: ThemeChoice, part: PartOfDay, systemDark: boolean): Theme {
  if (choice !== 'auto') return choice;
  return systemDark || part === 'night' ? 'dark' : 'light';
}

/** The mood for this moment, this course and this theme choice. */
export function moodFor({
  now,
  course,
  choice,
  systemDark,
  palette: paletteId = 'auto',
}: {
  now: Date;
  course: string;
  choice: ThemeChoice;
  systemDark: boolean;
  /** A palette id from PALETTES, or 'auto' for the time of day's. One that isn't offered for this course is ignored. */
  palette?: string;
}): Mood {
  const part = partOfDay(now);
  const theme = resolveTheme(choice, part, systemDark);
  const holiday = holidayOn(now, course);
  if (holiday) {
    return { part, theme, holiday, picked: null, palette: holiday[theme] };
  }
  const picked = paletteId === 'auto' ? undefined : palettesFor(course).find((x) => x.id === paletteId);
  if (picked) {
    return { part, theme, holiday: null, picked, palette: picked[theme] };
  }
  const palette = { ...BY_PART[theme][part], ...COURSE_AURORA[base(course)]?.[theme] };
  return { part, theme, holiday: null, picked: null, palette };
}

/** Writes a mood onto <html>: the theme, the part of day and holiday as data attributes, the palette as properties. */
export function applyMood(mood: Mood, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = mood.theme;
  root.dataset.mood = mood.part;
  if (mood.holiday) root.dataset.holiday = mood.holiday.id;
  else delete root.dataset.holiday;
  root.style.setProperty('--ground', mood.palette.ground);
  root.style.setProperty('--aurora-1', mood.palette.aurora1);
  root.style.setProperty('--aurora-2', mood.palette.aurora2);
  root.style.setProperty('--aurora-words', mood.palette.words);
}
