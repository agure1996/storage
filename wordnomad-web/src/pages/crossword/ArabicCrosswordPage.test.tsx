import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { CrosswordPage } from './CrosswordPage';

const AR = '*/api/pairs/en-GB/ar-SA';

/** Two Arabic words crossing at their first letter: باب (door) and بيت (house). */
beforeEach(() => {
  window.localStorage.setItem('wordnomad.pair', 'en-GB>ar-SA');
  server.use(
    http.get(`${AR}/content/word-bank`, () =>
      HttpResponse.json({
        entries: [
          { rank: 10, text: 'بَاب', translation: 'door', article: 'NONE', transliteration: 'bāb' },
          { rank: 11, text: 'بَيْت', translation: 'house', article: 'NONE', transliteration: 'bayt', dialect: 'بِيت' },
        ],
      }),
    ),
    http.get(`${AR}/content/sentences`, () =>
      HttpResponse.json({
        sentences: [
          { word: 'بَاب', text: 'افْتَحِ الْبَابَ.', translation: 'Open the door.' },
          { word: 'بَيْت', text: 'هَذَا بَيْتِي.', translation: 'This is my house.' },
        ],
      }),
    ),
    http.get(`${AR}/words`, () => HttpResponse.json([])),
    http.post(`${AR}/words/:id/answers`, async ({ params, request }) => {
      const body = (await request.json()) as { text: string; translation: string };
      return HttpResponse.json({ id: String(params.id), text: body.text, translation: body.translation, currentScore: 40, band: 'FADING', lastUsedAt: '2026-10-19T00:00:00Z', correctCount: 1, wrongCount: 0 });
    }),
  );
});

vi.mock('@/shared/lib/speech', async (original) => ({
  ...(await original<typeof import('@/shared/lib/speech')>()),
  speak: vi.fn(() => Promise.resolve()),
}));

describe('CrosswordPage in Arabic', () => {
  it('is a mirrored Arabic grid with English clues, and no de/het hint', async () => {
    renderWithApp(<CrosswordPage />);

    const clues = await screen.findByRole('region', { name: 'Clues' });
    expect(within(clues).getByRole('button', { name: /door/ })).toBeInTheDocument();
    const grid = screen.getByRole('group', { name: 'Crossword grid' });
    expect(grid).toHaveAttribute('dir', 'rtl');
    expect(grid).toHaveAttribute('lang', 'ar-SA');
    expect(screen.queryByRole('button', { name: 'Hint: de/het' })).not.toBeInTheDocument();
  });

  it('an English keyboard types the Arabic letters, and the two words get solved', async () => {
    const user = userEvent.setup();
    renderWithApp(<CrosswordPage />);

    await user.click(within(await screen.findByRole('region', { name: 'Clues' })).getByRole('button', { name: /door/ }));
    await user.keyboard('fhf'); // ب ا ب on the Arabic 101 layout
    expect(screen.getByRole('status')).toHaveTextContent('1 of 2 words done.');

    await user.click(within(screen.getByRole('region', { name: 'Clues' })).getByRole('button', { name: /house/ }));
    await user.keyboard('dj'); // ي ت (the shared ب is already there)
    expect(screen.getByRole('status')).toHaveTextContent('Done! 2 on your own, 0 with hints.');
  });
});
