import { readLocal, writeLocal } from './storage';
import { PHOTO_LOOKS, type PhotoLook } from './backgrounds';
import { moodFor, applyMood, type ThemeChoice } from './moods';

/**
 * How the app looks on this computer, as chosen in Settings → Appearance:
 * - theme: auto (follows the computer, and goes dark at night), light or dark;
 * - glass: full, or reduced (solid panels, for legibility or a slow machine);
 * - palette: 'auto' (the time of day's colours) or a palette's id (shared/lib/moods.ts → PALETTES);
 * - size: the whole app's zoom (90% to 150%): a real re-layout, not a stretched picture, so text stays sharp and the
 *   layout switches to its narrower arrangement when the zoomed page needs it (container queries on #root);
 * - look: how the photo of the course's country sits behind the glass: off (the aurora), crisp, soft, faded or depth
 *   (shared/lib/backgrounds.ts).
 * Remembered in this browser. The mood itself (shared/lib/moods.ts) is worked out from these, the time and the course.
 *
 * <html data-glass> says how panels are drawn: "bend" (blur and the SVG bend: Chromium), "blur" (other browsers) or
 * "solid" (reduced). global.css reads it.
 */
export type Transparency = 'full' | 'reduced';
export const SIZES = [0.9, 1, 1.1, 1.25, 1.5] as const;
export type Size = (typeof SIZES)[number];

export interface Appearance {
  theme: ThemeChoice;
  size: Size;
  glass: Transparency;
  palette: string;
  look: PhotoLook;
}

const THEME_KEY = 'wordnomad.theme';
const GLASS_KEY = 'wordnomad.glass';
const PALETTE_KEY = 'wordnomad.palette';
const LOOK_KEY = 'wordnomad.photoLook';
const SIZE_KEY = 'wordnomad.size';
const THEMES: ThemeChoice[] = ['auto', 'light', 'dark'];

function read(): Appearance {
  const theme = readLocal(THEME_KEY) as ThemeChoice | null;
  const look = readLocal(LOOK_KEY) as PhotoLook | null;
  const size = Number(readLocal(SIZE_KEY));
  return {
    theme: theme && THEMES.includes(theme) ? theme : 'auto',
    size: (SIZES as readonly number[]).includes(size) ? (size as Size) : 1,
    glass: readLocal(GLASS_KEY) === 'reduced' ? 'reduced' : 'full',
    palette: readLocal(PALETTE_KEY) ?? 'auto',
    // Someone who had switched photos off before there were looks keeps them off.
    look: look && PHOTO_LOOKS.includes(look) ? look : readLocal('wordnomad.photos') === 'off' ? 'off' : 'soft',
  };
}

/** Chromium is the one engine that draws an SVG filter inside backdrop-filter; others would drop the whole rule. */
function canBend(): boolean {
  if (typeof navigator === 'undefined') return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  return Boolean(brands?.some((b) => b.brand === 'Chromium'));
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** The app's size: CSS zoom on <html>, and --zoom for the few lengths measured against the window (100vw, 100vh). */
function applySize(size: Size): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.zoom = size === 1 ? '' : String(size);
  root.style.setProperty('--zoom', String(size));
}

function applyGlass(glass: Transparency): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.glass = glass === 'reduced' ? 'solid' : canBend() ? 'bend' : 'blur';
}

let current = read();
const listeners = new Set<() => void>();

export const appearance = {
  get: (): Appearance => current,
  set(change: Partial<Appearance>): void {
    current = { ...current, ...change };
    writeLocal(THEME_KEY, current.theme);
    writeLocal(GLASS_KEY, current.glass);
    writeLocal(PALETTE_KEY, current.palette);
    writeLocal(LOOK_KEY, current.look);
    writeLocal(SIZE_KEY, String(current.size));
    applyGlass(current.glass);
    applySize(current.size);
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/**
 * Applies the remembered appearance at start-up, before the first paint: the glass, and a first mood for the time of
 * day (the course is not known yet; the shell refines it as soon as it is).
 */
export function applyAppearance(now: Date = new Date()): void {
  current = read();
  applyGlass(current.glass);
  applySize(current.size);
  if (typeof document !== 'undefined') {
    applyMood(moodFor({ now, course: '', choice: current.theme, systemDark: systemPrefersDark(), palette: current.palette }));
  }
}
