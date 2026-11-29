import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { NOW } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { WordsPage } from './WordsPage';

const PAIR = '*/api/pairs/en-GB/nl-NL';

/** Records what the page sends, so tests can check the server is told about every answer. */
function captureRequests() {
  const sent: { method: string; url: string; body: unknown }[] = [];
  server.events.on('request:start', async ({ request }) => {
    if (request.method !== 'GET') {
      sent.push({ method: request.method, url: new URL(request.url).pathname, body: await request.clone().json() });
    }
  });
  return sent;
}

describe('WordsPage', () => {
  it('starts with a review round of your weakest words', async () => {
    renderWithApp(<WordsPage now={NOW} />);

    const review = await screen.findByRole('region', { name: 'Vandaag' });
    // the word on the front of the card; its back (the meaning) is hidden until turned over
    expect(within(review).getAllByText('eigenlijk')[0]).toBeInTheDocument();
    expect(within(review).getByRole('button', { name: 'Show meaning' })).toHaveAttribute('aria-pressed', 'false');
    expect(within(review).getByText('1 / 10')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Woorden' })).toBeInTheDocument();
  });

  it('saves a self-marked answer on the server and moves on', async () => {
    const user = userEvent.setup();
    const sent = captureRequests();
    renderWithApp(<WordsPage now={NOW} />);

    await user.click(await screen.findByRole('button', { name: 'Show meaning' }));
    expect(within(screen.getByRole('region', { name: 'Vandaag' })).getByText('actually')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /I knew it/ }));

    expect(await screen.findByText('2 / 10')).toBeInTheDocument();
    expect(sent).toContainEqual({ method: 'POST', url: '/api/pairs/en-GB/nl-NL/words/eigenlijk/answers', body: { correct: true } });
  });

  it('marks a typed answer and points out a wrong article', async () => {
    const user = userEvent.setup();
    renderWithApp(<WordsPage now={NOW} />);

    await user.click(await screen.findByRole('radio', { name: 'Type: English → Dutch' }));
    // The third card is the first new word: "het huis".
    await user.type(screen.getByRole('textbox', { name: 'Type the Dutch word' }), 'eigenlijk{Enter}');
    await user.click(await screen.findByRole('button', { name: /Next/ }));
    await user.type(screen.getByRole('textbox', { name: 'Type the Dutch word' }), 'misschien{Enter}');
    await user.click(await screen.findByRole('button', { name: /Next/ }));
    await user.type(screen.getByRole('textbox', { name: 'Type the Dutch word' }), 'de huis{Enter}');

    expect(await screen.findByRole('status')).toHaveTextContent('Right word, wrong article. It\'s het.');
  });

  it('adds a word', async () => {
    const user = userEvent.setup();
    const sent = captureRequests();
    renderWithApp(<WordsPage now={NOW} />);

    await user.type(await screen.findByRole('textbox', { name: 'Dutch word' }), 'de  tafel');
    await user.type(screen.getByRole('textbox', { name: 'English meaning' }), 'table');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Added de tafel. It comes up in your next round.')).toBeInTheDocument();
    expect(sent).toContainEqual({ method: 'PUT', url: '/api/pairs/en-GB/nl-NL/words/de-tafel', body: { text: 'de tafel', translation: 'table' } });
  });

  it('guesses the article of a compound from its last part', async () => {
    const user = userEvent.setup();
    renderWithApp(<WordsPage now={NOW} />);

    await user.type(await screen.findByRole('searchbox', { name: 'Search the dictionary' }), 'kookboek');

    expect(screen.getByText(/so it's most likely het kookboek/)).toBeInTheDocument();
  });

  it('explains what to do when the word bank cannot be loaded', async () => {
    server.use(http.get(`${PAIR}/content/word-bank`, () => HttpResponse.json({ detail: 'down' }, { status: 503 })));
    renderWithApp(<WordsPage now={NOW} />);

    expect(await screen.findByRole('alert')).toHaveTextContent("The WordNomad server isn't responding");
  });
});

describe('WordsPage inbox', () => {
  it('opens on a band from the link, shows the weakest word, and turns its card over', async () => {
    const user = userEvent.setup();
    renderWithApp(<WordsPage now={NOW} />, { route: '/words?band=fading' });

    const inbox = await screen.findByRole('region', { name: 'All tracked words' });
    expect(within(inbox).getByRole('button', { name: /^Fading/ })).toHaveAttribute('aria-pressed', 'true');
    const detail = within(inbox).getByRole('article', { name: 'eigenlijk' });
    await user.click(within(detail).getByRole('button', { name: 'Show what eigenlijk means' }));
    expect(within(detail).getByRole('button', { name: 'Show eigenlijk again' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(detail).getByText('actually')).toBeInTheDocument();
  });
});
