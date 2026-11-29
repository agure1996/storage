import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { WordSearchPage } from './WordSearchPage';

const AR = '*/api/pairs/en-GB/ar-SA';
const WORDS: [string, string][] = [
  ['كِتَاب', 'book'],
  ['بَيْت', 'house'],
  ['قَلَم', 'pen'],
  ['سَيَّارَة', 'car'],
  ['حَلِيب', 'milk'],
];

beforeEach(() => {
  window.localStorage.setItem('wordnomad.pair', 'en-GB>ar-SA');
  server.use(
    http.get(`${AR}/content/word-bank`, () => HttpResponse.json({ entries: WORDS.map(([text, translation], i) => ({ rank: i + 1, text, translation, article: 'NONE' })) })),
    http.get(`${AR}/content/sentences`, () => HttpResponse.json({ sentences: WORDS.map(([word, translation]) => ({ word, text: `${word}.`, translation })) })),
    http.get(`${AR}/words`, () => HttpResponse.json([])),
  );
});

vi.mock('@/shared/lib/speech', async (original) => ({
  ...(await original<typeof import('@/shared/lib/speech')>()),
  speak: vi.fn(() => Promise.resolve()),
}));

describe('WordSearchPage in Arabic', () => {
  it('hides the Arabic words in a mirrored grid of Arabic letters, and lists them with their vowel marks', async () => {
    renderWithApp(<WordSearchPage />);

    const grid = await screen.findByRole('group', { name: 'Letter grid' });
    expect(grid).toHaveAttribute('dir', 'rtl');
    expect(grid).toHaveAttribute('lang', 'ar-SA');
    expect(within(grid).getAllByRole('button').map((b) => b.textContent).join('')).toMatch(/^[ء-ي]+$/);
    const list = screen.getByRole('region', { name: /words to find/i });
    expect(within(list).getByText('كِتَاب')).toBeInTheDocument();
  });
});
