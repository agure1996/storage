import { describe, expect, it } from 'vitest';
import { grade, letterDiff, splitArticle } from './grading';

describe('splitArticle', () => {
  it('separates de/het and drops reader hints', () => {
    expect(splitArticle('Het Jaar')).toEqual({ article: 'het', word: 'jaar' });
    expect(splitArticle('werken (werk / werkt)')).toEqual({ article: '', word: 'werken' });
  });
});

describe('grade', () => {
  it('accepts the word without its article, but says so', () => {
    expect(grade('de fiets', 'fiets')).toEqual({ ok: true, missingArticle: true });
    expect(grade('de fiets', '  De   Fiets ')).toEqual({ ok: true, missingArticle: false });
  });

  it('points out a wrong article and a wrong word separately', () => {
    expect(grade('het huis', 'de huis')).toMatchObject({ ok: false, reason: 'wrong-article' });
    expect(grade('het huis', 'het hius')).toMatchObject({ ok: false, reason: 'wrong-word', typedWord: 'hius' });
    expect(grade('het huis', '')).toMatchObject({ ok: false, reason: 'gave-up' });
  });
});

describe('letterDiff', () => {
  it('marks the letters that differ', () => {
    expect(letterDiff('huis', 'hius').map((l) => l.right)).toEqual([true, false, false, true]);
  });

  it('Arabic: vowel marks and hamza seats on alif don\'t count, and the Khaleeji form is right too', () => {
    expect(grade('أَنَا', 'انا')).toEqual({ ok: true, missingArticle: false });
    expect(grade('بَيْت', 'بيت ')).toEqual({ ok: true, missingArticle: false });
    expect(grade('مَاذَا', 'شو', ['شُو'])).toEqual({ ok: true, missingArticle: false });
    expect(grade('مَاذَا', 'متى', ['شُو'])).toMatchObject({ ok: false, reason: 'wrong-word' });
  });
});
