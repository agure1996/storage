import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guessesFor, recognizeSpeech, RecognitionError, soundsEnglish, stopListening } from './speechRecognition';

/** A stand-in for the browser's recogniser: the test says what it hears, when. */
class FakeRecognizer {
  static last: FakeRecognizer;
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  private results: { isFinal: boolean; alternatives: string[] }[] = [];
  constructor() {
    FakeRecognizer.last = this;
  }
  startedWith: unknown = null;
  start(track?: unknown) {
    this.startedWith = track ?? null;
  }
  stop() {
    this.onend?.();
  }
  abort() {
    this.onend?.();
  }
  /** Hears one piece of speech, with its alternatives, best first. */
  hear(alternatives: string[], isFinal = true) {
    const index = this.results.length;
    this.results.push({ isFinal, alternatives });
    const results = this.results.map((r) =>
      Object.assign(
        r.alternatives.map((transcript) => ({ transcript })),
        { isFinal: r.isFinal },
      ),
    );
    this.onresult?.({ resultIndex: index, results });
  }
}

describe('recognizeSpeech', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognizer);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('keeps listening through a pause and joins what was said', async () => {
    const heard: string[] = [];
    const done = recognizeSpeech('ar-SA', { onInterim: (t) => heard.push(t) });
    const r = FakeRecognizer.last;
    expect(r.lang).toBe('ar-SA');
    expect(r.continuous).toBe(true);

    r.hear(['أبي']);
    vi.advanceTimersByTime(1500); // a breath: still listening
    r.hear(['قهوة']);
    vi.advanceTimersByTime(1800); // then quiet: done

    await expect(done).resolves.toEqual(['أبي قهوة']);
    expect(heard.at(-1)).toBe('أبي قهوة');
  });

  it('for Arabic, puts the Arabic guesses first and drops an English mishearing', async () => {
    const done = recognizeSpeech('ar-SA');
    FakeRecognizer.last.hear(["Gumtree's, shake it up", 'أبي قهوة', 'أريد قهوة']);
    vi.advanceTimersByTime(2000);
    await expect(done).resolves.toEqual(['أبي قهوة', 'أريد قهوة']);
  });

  it('reports English heard instead of Arabic, rather than passing it on as an answer', async () => {
    const done = recognizeSpeech('ar-EG');
    FakeRecognizer.last.hear(["Gumtree's, shake it up"]);
    vi.advanceTimersByTime(2000);
    await expect(done).rejects.toMatchObject({ problem: 'wrong-language' });
  });

  it('pressing the mic again stops at once and keeps what was heard', async () => {
    const done = recognizeSpeech('nl-NL');
    FakeRecognizer.last.hear(['een koffie graag']);
    stopListening();
    await expect(done).resolves.toEqual(['een koffie graag']);
  });

  it('gives a few seconds to start talking, then says nothing was heard', async () => {
    const done = recognizeSpeech('nl-NL');
    vi.advanceTimersByTime(6000);
    FakeRecognizer.last.hear(['hallo']);
    vi.advanceTimersByTime(2000);
    await expect(done).resolves.toEqual(['hallo']);

    const silent = recognizeSpeech('nl-NL');
    vi.advanceTimersByTime(8000);
    await expect(silent).rejects.toBeInstanceOf(RecognitionError);
  });
});

describe('guessesFor', () => {
  it('keeps Dutch guesses and drops English ones for Dutch', () => {
    expect(guessesFor('nl-NL', [' I want a coffee ', 'ik wil een koffie', 'is het hier?', ''])).toEqual(['ik wil een koffie', 'is het hier?']);
    expect(guessesFor('nl-NL', ["it's in the box"])).toEqual([]);
  });

  it('keeps only Arabic script for Arabic, and everything for English', () => {
    expect(guessesFor('ar-AE', ['shake it up', 'أبي قهوة'])).toEqual(['أبي قهوة']);
    expect(guessesFor('en-GB', ['the bike'])).toEqual(['the bike']);
  });
});

describe('soundsEnglish', () => {
  it('tells English from Dutch by their small words', () => {
    expect(soundsEnglish("Gumtree's, shake it up")).toBe(true);
    expect(soundsEnglish('Mag ik de rekening?')).toBe(false);
    expect(soundsEnglish('fiets')).toBe(false);
  });
});

it('for Dutch, reports English heard instead of Dutch', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognizer);
  const done = recognizeSpeech('nl-NL');
  FakeRecognizer.last.hear(['what is the price']);
  vi.advanceTimersByTime(2000);
  await expect(done).rejects.toMatchObject({ problem: 'wrong-language' });
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('listens to the microphone chosen in Settings, and lets it go afterwards', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognizer);
  const track = { stop: vi.fn() };
  const getUserMedia = vi.fn(async () => ({ getAudioTracks: () => [track], getTracks: () => [track] }));
  vi.stubGlobal('navigator', { ...navigator, mediaDevices: { getUserMedia } });

  const done = recognizeSpeech('nl-NL');
  await vi.waitFor(() => expect(FakeRecognizer.last.startedWith).toBe(track));
  expect(getUserMedia).toHaveBeenCalledWith({ audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true } });
  FakeRecognizer.last.hear(['hallo']);
  vi.advanceTimersByTime(2000);

  await expect(done).resolves.toEqual(['hallo']);
  expect(track.stop).toHaveBeenCalled();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
