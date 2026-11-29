import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { PracticePage } from './PracticePage';

/** The pool is huis, boek, stad; with random() = 0.5 the first item is always "boek". */
beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
});
afterEach(() => vi.restoreAllMocks());

function captureRequests() {
  const sent: { url: string; body: unknown }[] = [];
  server.events.on('request:start', async ({ request }) => {
    if (request.method === 'POST') sent.push({ url: new URL(request.url).pathname, body: await request.clone().json() });
  });
  return sent;
}

describe('PracticePage', () => {
  it('dictation: marks a right answer and saves it as an attempt and on the word', async () => {
    const user = userEvent.setup();
    const sent = captureRequests();
    renderWithApp(<PracticePage />);

    await user.type(await screen.findByRole('textbox', { name: 'Type what you hear' }), 'Boek{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('Right!');
    await user.click(screen.getByRole('button', { name: /Next/ }));

    await vi.waitFor(() => expect(sent).toHaveLength(2));
    expect(sent).toContainEqual({ url: '/api/pairs/en-GB/nl-NL/attempts', body: { mode: 'DICTATION', level: 'WORDS', correct: true } });
    expect(sent).toContainEqual({ url: '/api/pairs/en-GB/nl-NL/words/het-boek/answers', body: { correct: true, text: 'het boek', translation: 'book' } });
  });

  it('dictation: one letter off is "almost", and the wrong letter is shown', async () => {
    const user = userEvent.setup();
    renderWithApp(<PracticePage />);

    await user.type(await screen.findByRole('textbox', { name: 'Type what you hear' }), 'boak{Enter}');

    expect(screen.getByRole('status')).toHaveTextContent('Almost. 1 letter off.');
    expect(screen.getByText('You wrote: boak')).toBeInTheDocument();
  });

  it('comprehension: an answer it cannot match is marked by you', async () => {
    const user = userEvent.setup();
    renderWithApp(<PracticePage />);

    await user.click(await screen.findByRole('radio', { name: /Begrijpen/ }));
    await user.type(screen.getByRole('textbox', { name: 'Type the English meaning' }), 'novel{Enter}');

    expect(screen.getByRole('status')).toHaveTextContent('Compare:');
    expect(screen.getByRole('button', { name: /I was right/ })).toBeInTheDocument();
  });

  it('sentences level asks for a whole sentence, and never repeats the last item', async () => {
    const user = userEvent.setup();
    renderWithApp(<PracticePage />);

    await user.click(await screen.findByRole('radio', { name: 'Sentences' }));
    await user.click(screen.getByRole('button', { name: 'Show me' }));

    // "boek" was just asked, so the next pick is from huis and stad.
    expect(screen.getByText('De stad is mooi.')).toBeInTheDocument();
  });

  it('speaking explains when the browser cannot listen', async () => {
    const user = userEvent.setup();
    renderWithApp(<PracticePage />);

    await user.click(await screen.findByRole('radio', { name: /Spreken/ }));

    expect(screen.getByText(/can't listen to your voice/)).toBeInTheDocument();
  });
});
