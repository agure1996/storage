import { useEffect, useState } from 'react';

/**
 * Photo backgrounds: one photo per course, and per dialect where the place differs (Dutch: the Netherlands; Arabic:
 * the Gulf; Egyptian Arabic: Cairo). It stays put while you work: it changes only when you switch course or dialect,
 * never from page to page or scene to scene.
 *
 * The photos are not part of the app; wordnomad-tools/get_backgrounds.py downloads them once into public/backgrounds/
 * and writes public/backgrounds/credits.json: for each slot, the file and who took it under which licence. Slots:
 * "<course>-<dialect region>" (ar-EG: Cairo), then "<course>" (nl, ar). No photo for a slot shows the aurora.
 */
export interface Photo {
  file: string;
  title: string;
  artist: string;
  licence: string;
  licenceUrl?: string;
  source: string;
}

export interface PhotoCredits {
  slots: Record<string, Photo>;
}

const base = (code: string) => code.split('-')[0]?.toLowerCase() ?? code;
const region = (locale: string | null | undefined) => locale?.split('-')[1]?.toUpperCase();

/** The photo for this course and dialect, or null. */
export function photoFor(credits: PhotoCredits | null, course: string, dialect: string | null | undefined): Photo | null {
  if (!credits || !course) return null;
  const b = base(course);
  const r = region(dialect);
  const order = [r && `${b}-${r}`, b].filter(Boolean) as string[];
  for (const slot of order) {
    const photo = credits.slots[slot];
    if (photo) return photo;
  }
  return null;
}

/** The URL a photo is served at (Vite serves public/ at the root). */
export const photoUrl = (photo: Photo) => `/backgrounds/${photo.file}`;

let credits: PhotoCredits | null = null;
let loading: Promise<PhotoCredits | null> | null = null;

function loadCredits(): Promise<PhotoCredits | null> {
  loading ??= fetch('/backgrounds/credits.json')
    .then((r) => (r.ok ? (r.json() as Promise<PhotoCredits>) : null))
    .then((c) => (credits = c && typeof c.slots === 'object' ? c : null))
    .catch(() => null);
  return loading;
}

/** The downloaded photos and their credits, or null while loading or when none were downloaded. */
export function usePhotoCredits(): PhotoCredits | null {
  const [value, setValue] = useState(credits);
  useEffect(() => {
    let live = true;
    void loadCredits().then((c) => live && setValue(c));
    return () => {
      live = false;
    };
  }, []);
  return value;
}

/**
 * How the photo sits behind the glass (Settings → Appearance → Background). Only the photo changes; the glass
 * panels stay the same in every look. Off shows the aurora instead.
 * - crisp: the photo as it is;
 * - soft: a touch of blur, at full strength (the default);
 * - faded: sharp, but quiet: the page colour shows through;
 * - depth: sharp above, softly blurred behind the panels.
 */
export type PhotoLook = 'off' | 'crisp' | 'soft' | 'faded' | 'depth';
export const PHOTO_LOOKS: PhotoLook[] = ['off', 'crisp', 'soft', 'faded', 'depth'];

export interface LookStyle {
  /** Blur on the whole photo, in px. */
  blur: number;
  /** How strongly the photo shows, 0–1; the page colour shows through the rest. */
  strength: number;
  /** A second, blurred copy under the panels (from about a third of the way down). */
  depth: boolean;
}

export const LOOK_STYLE: Record<Exclude<PhotoLook, 'off'>, LookStyle> = {
  crisp: { blur: 0, strength: 1, depth: false },
  soft: { blur: 4, strength: 1, depth: false },
  faded: { blur: 0, strength: 0.55, depth: false },
  depth: { blur: 0, strength: 1, depth: true },
};
