import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { CrosswordPage } from './CrosswordPage';

/** Two words that cross at their first letter: kat (cat) and kip (chicken). Whichever way they're placed, the clues are the same. */
beforeEach(() => {
  server.use(
    http.get('*/content/word-bank', () =>
      HttpResponse.json({
        entries: [
          { rank: 900, text: 'kat', translation: 'cat', article: 'DE' },
          { rank: 901, text: 'kip', translation: 'chicken', article: 'DE' },
        ],
      }),
    ),
    http.get('*/content/sentences', () =>
      HttpResponse.json({
        sentences: [
          { word: 'kat', text: 'De kat slaapt.', translation: 'The cat is sleeping.' },
          { word: 'kip', text: 'De kip legt een ei.', translation: 'The chicken lays an egg.' },
        ],
      }),
    ),
  );
});

function captureAnswers() {
  const sent: unknown[] = [];
  server.events.on('request:start', async ({ request }) => {
    if (request.method === 'POST') sent.push({ url: new URL(request.url).pathname, body: await request.clone().json() });
  });
  return sent;
}

async function openClue(user: ReturnType<typeof userEvent.setup>, meaning: string) {
  const clues = await screen.findByRole('region', { name: 'Clues' });
  await user.click(within(clues).getByRole('button', { name: new RegExp(meaning) }));
}

describe('CrosswordPage', () => {
  it('shows a clue per word, across and down', async () => {
    renderWithApp(<CrosswordPage />);

    const clues = await screen.findByRole('region', { name: 'Clues' });
    expect(within(clues).getByRole('button', { name: /cat/ })).toBeInTheDocument();
    expect(within(clues).getByRole('button', { name: /chicken/ })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 words. Click a square or a clue to start.');
  });

  it('type a word from its clue: it is solved, shown with its sentence, and saved as right', async () => {
    const user = userEvent.setup();
    const sent = captureAnswers();
    renderWithApp(<CrosswordPage />);

    await openClue(user, 'cat');
    await user.keyboard('kat');

    expect(screen.getByRole('status')).toHaveTextContent('1 of 2 words done.');
    expect(within(screen.getByRole('region', { name: 'Opgelost (Solved)' })).getByText('De kat slaapt.')).toBeInTheDocument();
    await vi.waitFor(() => expect(sent).toContainEqual({ url: '/api/pairs/en-GB/nl-NL/words/de-kat/answers', body: { correct: true, text: 'de kat', translation: 'cat' } }));
  });

  it('the shared first letter is kept when you then type the crossing word', async () => {
    const user = userEvent.setup();
    renderWithApp(<CrosswordPage />);

    await openClue(user, 'cat');
    await user.keyboard('kat');
    await openClue(user, 'chicken');
    await user.keyboard('ip');

    expect(screen.getByRole('status')).toHaveTextContent('Done! 2 on your own, 0 with hints.');
  });

  it('check shows wrong letters', async () => {
    const user = userEvent.setup();
    renderWithApp(<CrosswordPage />);

    await openClue(user, 'cat');
    await user.keyboard('kx');
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByRole('status')).toHaveTextContent('1 wrong letter (in red).');
    expect(screen.getAllByRole('textbox').filter((i) => i.getAttribute('aria-invalid') === 'true')).toHaveLength(1);
  });

  it('hints: de/het shows the article; a word finished with hints is saved as wrong', async () => {
    const user = userEvent.setup();
    const sent = captureAnswers();
    renderWithApp(<CrosswordPage />);

    await openClue(user, 'chicken');
    await user.click(screen.getByRole('button', { name: 'Hint: de/het' }));
    expect(screen.getByRole('status')).toHaveTextContent("It's a de-word.");
    expect(screen.getByText('de …')).toBeInTheDocument();

    for (let i = 0; i < 3; i++) await user.click(screen.getByRole('button', { name: 'Hint: letter' }));

    expect(within(screen.getByRole('region', { name: 'Opgelost (Solved)' })).getByText('with hint')).toBeInTheDocument();
    await vi.waitFor(() => expect(sent).toContainEqual({ url: '/api/pairs/en-GB/nl-NL/words/de-kip/answers', body: { correct: false, text: 'de kip', translation: 'chicken' } }));
  });

  it('the answers are folded away until you ask', async () => {
    const user = userEvent.setup();
    renderWithApp(<CrosswordPage />);

    const toggle = await screen.findByText('Show answers and meanings');
    expect(screen.getByText('de kip')).not.toBeVisible();
    await user.click(toggle);
    expect(screen.getByText('de kip')).toBeVisible();
  });
});
