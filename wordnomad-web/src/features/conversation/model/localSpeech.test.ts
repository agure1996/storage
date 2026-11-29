import { describe, expect, it } from 'vitest';
import type { Scene, TalkStyle } from './conversation';
import { profileFor, scenesFor, type SpeechProfile } from './localSpeech';

const scene = (id: string, dialect: string | null) => ({ id, dialect }) as Scene;
const style = (dialect: string | null) => ({ id: 's', dialect }) as TalkStyle;
const scenes = [scene('gahwa', 'ar-AE'), scene('koshary', 'ar-EG'), scene('anywhere', null)];

const egyptian: SpeechProfile = {
  dialect: 'ar-EG',
  summary: 'Cairo Arabic, fast and playful.',
  habits: ['Replies outdo the greeting.'],
  sections: [
    { id: 'greetings', title: 'Greetings and their replies', phrases: [{ text: 'صباح الخير', transliteration: 'ṣabāḥ il-khēr', meaning: 'Good morning', reply: 'صباح النور', replyTransliteration: 'ṣabāḥ in-nūr' }] },
    { id: 'address', title: 'Calling people', phrases: [{ text: 'يا باشا', transliteration: 'ya bāsha', meaning: 'boss', note: 'Friendly, to any man.' }] },
  ],
};

describe('local speech', () => {
  it('offers the scenes set where the style is spoken, plus those that fit anywhere', () => {
    expect(scenesFor(scenes, style('ar-EG')).map((s) => s.id)).toEqual(['koshary', 'anywhere']);
    expect(scenesFor(scenes, style('ar-AE')).map((s) => s.id)).toEqual(['gahwa', 'anywhere']);
    // the standard language gets every scene, and a dialect without scenes falls back to all of them
    expect(scenesFor(scenes, style(null))).toHaveLength(3);
    expect(scenesFor([scene('gahwa', 'ar-AE')], style('ar-EG')).map((s) => s.id)).toEqual(['gahwa']);
  });

  it('finds the profile for a dialect', () => {
    expect(profileFor([egyptian], 'ar-EG')).toBe(egyptian);
    expect(profileFor([egyptian], 'ar-AE')).toBeUndefined();
    expect(profileFor([egyptian], null)).toBeUndefined();
  });
});
