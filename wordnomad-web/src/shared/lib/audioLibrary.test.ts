import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { findRecording, parseAudioIndex, requestRecording, resetRequestedRecordings, RETRY_AFTER_MS, voiceKeyFor } from './audioLibrary';

const index = parseAudioIndex('window.AUDIO = {\n"nl-f|de fiets": "a.mp3",\n"nl-m|de fiets": "b.mp3",\n"nl-c|hallo": "c.mp3"\n};\n');

describe('audio library', () => {
  it('reads the index the audio script writes', () => {
    expect(Object.keys(index)).toHaveLength(3);
    expect(parseAudioIndex('not an index')).toEqual({});
  });

  it('finds the recording for a voice, falling back to another native voice', () => {
    expect(findRecording(index, 'de fiets', 'nl-NL')).toBe('/audio/a.mp3');
    expect(findRecording(index, 'de fiets', 'nl-NL', 'male')).toBe('/audio/b.mp3');
    expect(findRecording(index, 'Hallo', 'nl-NL', 'male')).toBe('/audio/c.mp3');
    expect(findRecording(index, 'hallo', 'nl-NL', 'colette')).toBe('/audio/c.mp3');
    expect(findRecording(index, 'de fiets', 'nl-NL', 'colette')).toBe('/audio/a.mp3');
    expect(findRecording(index, 'onbekend', 'nl-NL')).toBeUndefined();
  });

  it('a dialect is heard in its own voices: Khaleeji in the Emirati ones, Egyptian in the Egyptian ones', () => {
    const arabic = parseAudioIndex('{"ar-g|شلونك": "g.mp3", "ar-k|شلونك": "k.mp3", "ar-e|إزيك": "e.mp3", "ar-s|إزيك": "s.mp3"}');
    expect(findRecording(arabic, 'شلونك', 'ar-AE', 'dialectMale')).toBe('/audio/k.mp3');
    expect(findRecording(arabic, 'إزيك', 'ar-EG', 'dialect')).toBe('/audio/e.mp3');
    expect(findRecording(arabic, 'إزيك', 'ar-EG', 'dialectMale')).toBe('/audio/s.mp3');
    // an Egyptian line is never read by a Gulf voice, even when only that one is recorded
    expect(findRecording(arabic, 'شلونك', 'ar-EG', 'dialect')).toBeUndefined();
  });
});

describe('recording on request', () => {
  beforeEach(() => resetRequestedRecordings());
  afterEach(() => vi.restoreAllMocks());

  /** Replaces fetch for these tests: answers every call with `body` and `status`, and records what was sent. */
  function answer(body: object, status = 200) {
    const sent: unknown[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      sent.push(await (input as Request).json());
      return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    });
    return sent;
  }

  it('maps a voice to the server\'s key, and knows which voices exist', () => {
    expect(voiceKeyFor('ar-AE', 'dialect')).toBe('ar-g');
    expect(voiceKeyFor('ar-EG', 'dialect')).toBe('ar-e');
    expect(voiceKeyFor('ar-EG', 'dialectMale')).toBe('ar-s');
    expect(voiceKeyFor('ar-SA', 'male')).toBe('ar-m');
    expect(voiceKeyFor('nl-NL', 'colette')).toBe('nl-c');
    expect(voiceKeyFor('en-GB', 'female')).toBe('en');
    expect(voiceKeyFor('nl-NL', 'dialect')).toBeNull();
    expect(voiceKeyFor('es-ES', 'female')).toBeNull();
  });

  it('asks the server once per text and voice, and plays what it returns', async () => {
    const asked = answer({ url: '/audio/ar/63df012d89a9bb05.mp3', made: true });

    expect(await requestRecording('شلونك؟', 'ar-AE', 'dialect')).toBe('/audio/ar/63df012d89a9bb05.mp3');
    expect(await requestRecording('شلونك؟', 'ar-AE', 'dialect')).toBe('/audio/ar/63df012d89a9bb05.mp3');
    expect(asked).toEqual([{ text: 'شلونك؟', voice: 'ar-g' }]);
  });

  it('after a failure it stops asking for a minute, so a missing voice service never makes playing wait', async () => {
    const sent = answer({ status: 503 }, 503);

    expect(await requestRecording('hallo', 'nl-NL')).toBeUndefined();
    expect(await requestRecording('dag', 'nl-NL')).toBeUndefined();
    expect(sent).toHaveLength(1);
    expect(await requestRecording('dag', 'nl-NL', 'female', Date.now() + RETRY_AFTER_MS + 1)).toBeUndefined();
    expect(sent).toHaveLength(2);
  });
});

