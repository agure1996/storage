import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speak } from '@/shared/lib/speech';
import { wordBank } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { ListeningPage } from './ListeningPage';

// Speech is the browser's job; here we only check what the page asks it to say, and how.
vi.mock('@/shared/lib/speech', async (original) => ({
  ...(await original<typeof import('@/shared/lib/speech')>()),
  speak: vi.fn(() => Promise.resolve()),
  stopSpeaking: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('wordnomad.listening.current', 'a1-cafe');
});
afterEach(() => vi.mocked(speak).mockClear());

const dialogueCard = async () => screen.findByRole('region', { name: 'Dialogue' });

describe('ListeningPage', () => {
  it('opens a dialogue at your level with the text hidden, and plays it in both voices', async () => {
    const user = userEvent.setup();
    renderWithApp(<ListeningPage />);
    const card = await dialogueCard();

    expect(within(card).getByRole('heading', { name: 'In het café' })).toBeInTheDocument();
    expect(within(card).getByRole('radio', { name: 'My level (A1)' })).toBeChecked();
    expect(within(card).getAllByText('Text hidden until you have answered the questions.')).toHaveLength(2);

    await user.click(within(card).getByRole('button', { name: 'Play all' }));
    await waitFor(() => expect(speak).toHaveBeenCalledTimes(2));
    expect(speak).toHaveBeenNthCalledWith(1, 'Wat wil je drinken?', 'nl-NL', { voice: 'female', rate: 0.85 });
    expect(speak).toHaveBeenNthCalledWith(2, 'Een koffie en de rekening, graag.', 'nl-NL', { voice: 'male', rate: 0.85 });
  });

  it('saves each answer as a listening attempt, then shows the score, the text and its new words', async () => {
    const saved: unknown[] = [];
    server.use(
      http.post('*/api/pairs/en-GB/nl-NL/attempts', async ({ request }) => {
        saved.push(await request.json());
        return HttpResponse.json({ id: 1, mode: 'LISTENING', level: 'A1', correct: true, attemptedAt: '2026-10-16T20:31:00Z' });
      }),
      http.get('*/api/pairs/en-GB/nl-NL/content/word-bank', () => HttpResponse.json({ entries: [...wordBank, { rank: 412, text: 'rekening', translation: 'bill', article: 'DE' }] })),
    );
    const user = userEvent.setup();
    renderWithApp(<ListeningPage />);
    const card = await dialogueCard();

    await user.click(within(card).getByRole('button', { name: 'Coffee' }));
    await user.click(within(card).getByRole('button', { name: 'A menu' }));

    expect(within(card).getByText('1 of 2 right')).toBeInTheDocument();
    await waitFor(() => expect(saved).toEqual([
      { mode: 'LISTENING', level: 'A1', correct: true },
      { mode: 'LISTENING', level: 'A1', correct: false },
    ]));
    expect(within(card).getByLabelText('rekening, new word: bill')).toBeInTheDocument();
    expect(within(card).getByText('1 of 2 heard at A1')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('wordnomad.listening.seen.en-GB>nl-NL') ?? '{}')).toHaveProperty('a1-cafe');

    await user.click(within(card).getByRole('button', { name: 'Next dialogue' }));
    expect(within(card).getByRole('heading', { name: 'Op de markt' })).toBeInTheDocument();
  });

  it('a fixed level shows that level’s dialogues', async () => {
    const user = userEvent.setup();
    renderWithApp(<ListeningPage />);
    const card = await dialogueCard();

    await user.click(within(card).getByRole('radio', { name: 'A0' }));

    expect(within(card).getByRole('heading', { name: 'Kennismaken' })).toBeInTheDocument();
    expect(localStorage.getItem('wordnomad.listening.level.en-GB>nl-NL')).toBe('A0');
  });

  it('build a sentence: tap the words in order, then check', async () => {
    const user = userEvent.setup();
    renderWithApp(<ListeningPage />);
    const task = await screen.findByRole('group', { name: 'Now I live in England.' });

    await user.click(within(task).getByRole('button', { name: 'Check' }));
    expect(within(task).getByRole('status')).toHaveTextContent('Use all the words.');

    const bank = within(task).getByLabelText('Words to place');
    for (const word of ['Nu', 'woon', 'ik', 'in', 'Engeland.']) {
      await user.click(within(bank).getByRole('button', { name: word }));
    }
    await user.click(within(task).getByRole('button', { name: 'Check' }));

    expect(within(task).getByRole('status')).toHaveTextContent('Well done!');
    expect(speak).toHaveBeenLastCalledWith('Nu woon ik in Engeland.', 'nl-NL', { voice: 'female', rate: 0.85 });
  });

  it('compare plays the English sound-alike, then the Dutch word', async () => {
    const user = userEvent.setup();
    renderWithApp(<ListeningPage />);

    await user.click(await screen.findByRole('button', { name: 'Compare how with huis' }));

    await waitFor(() => expect(speak).toHaveBeenCalledTimes(2));
    expect(speak).toHaveBeenNthCalledWith(1, 'how', 'en-GB', { rate: 0.8 });
    expect(speak).toHaveBeenNthCalledWith(2, 'huis', 'nl-NL', { voice: 'female', rate: 0.7 });
  });
});
