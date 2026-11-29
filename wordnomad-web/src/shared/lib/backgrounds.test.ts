import { describe, expect, it } from 'vitest';
import { photoFor, type Photo, type PhotoCredits } from './backgrounds';

const photo = (file: string): Photo => ({ file, title: file, artist: 'someone', licence: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/' });
const credits: PhotoCredits = { slots: { nl: photo('nl.jpg'), ar: photo('ar.jpg'), 'ar-EG': photo('ar-eg.jpg') } };

describe('photoFor', () => {
  it("takes the dialect's place when it has one, else the course's country", () => {
    expect(photoFor(credits, 'nl-NL', null)?.file).toBe('nl.jpg');
    expect(photoFor(credits, 'ar-SA', 'ar-EG')?.file).toBe('ar-eg.jpg');
    expect(photoFor(credits, 'ar-SA', 'ar-AE')?.file).toBe('ar.jpg');
    expect(photoFor(credits, 'ar-SA', null)?.file).toBe('ar.jpg');
  });

  it('has nothing when no photos were downloaded or the course has none', () => {
    expect(photoFor(null, 'nl-NL', null)).toBeNull();
    expect(photoFor(credits, 'de-DE', null)).toBeNull();
  });
});
