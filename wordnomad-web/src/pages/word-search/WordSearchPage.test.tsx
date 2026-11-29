import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { WordSearchPage } from './WordSearchPage';

/** The fixtures have three hideable words (with a sentence): huis, boek, stad. */

/** Reads the rendered grid back and returns the first and last cell button of a word hidden in it. */
function locate(word: string) {
  const cells = within(screen.getByRole('group', { name: 'Letter grid' })).getAllByRole('button');
  const size = Math.sqrt(cells.length);
  const at = (r: number, c: number) => (r >= 0 && r < size && c >= 0 && c < size ? cells[r * size + c] : undefined);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [-1, 1]] as const) {
        const line = [...word].map((_, k) => at(r + dr * k, c + dc * k));
        if (line.every((cell, k) => cell?.textContent === word[k])) return { first: line[0]!, last: line[line.length - 1]! };
      }
    }
  }
  throw new Error(`${word} is not in the grid`);
}

function captureAnswers() {
  const sent: { url: string; body: unknown }[] = [];
  server.events.on('request:start', async ({ request }) => {
    if (request.method === 'POST') sent.push({ url: new URL(request.url).pathname, body: await request.clone().json() });
  });
  return sent;
}

describe('WordSearchPage', () => {
  it('hides the words and lists them', async () => {
    renderWithApp(<WordSearchPage />);

    const list = await screen.findByRole('region', { name: 'Words to find' });
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['boekbook', 'huishouse', 'stadcity']);
    expect(screen.getByRole('status')).toHaveTextContent('3 words hidden');
  });

  it('tap the first letter, then the last: the word is found, shown with its sentence, and saved as right', async () => {
    const user = userEvent.setup();
    const sent = captureAnswers();
    renderWithApp(<WordSearchPage />);
    await screen.findByRole('region', { name: 'Words to find' });

    const { first, last } = locate('huis');
    await user.click(first);
    expect(screen.getByRole('status')).toHaveTextContent('Now tap the last letter.');
    await user.click(last);

    expect(screen.getByRole('status')).toHaveTextContent('Found huis! 2 to go.');
    expect(within(screen.getByRole('region', { name: 'Gevonden (Found)' })).getByText('Het huis is groot.')).toBeInTheDocument();
    expect(screen.getByText('1 of 3 found')).toBeInTheDocument();
    await vi.waitFor(() => expect(sent).toContainEqual({ url: '/api/pairs/en-GB/nl-NL/words/het-huis/answers', body: { correct: true, text: 'het huis', translation: 'house' } }));
  });

  it('works backwards and from the keyboard too', async () => {
    const user = userEvent.setup();
    renderWithApp(<WordSearchPage />);
    await screen.findByRole('region', { name: 'Words to find' });

    const { first, last } = locate('stad');
    last.focus();
    await user.keyboard('{Enter}');
    first.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('status')).toHaveTextContent('Found stad!');
  });

  it('two letters that are not on one line are not a word', async () => {
    const user = userEvent.setup();
    renderWithApp(<WordSearchPage />);
    await screen.findByRole('region', { name: 'Words to find' });

    const grid = within(screen.getByRole('group', { name: 'Letter grid' }));
    await user.click(grid.getByRole('button', { name: /row 1, column 1$/ }));
    await user.click(grid.getByRole('button', { name: /row 2, column 3$/ }));

    expect(screen.getByRole('status')).toHaveTextContent('Not a word from the list. Try again.');
  });

  it('a word found after a hint is saved as wrong, so it comes back sooner', async () => {
    const user = userEvent.setup();
    const sent = captureAnswers();
    vi.spyOn(Math, 'random').mockReturnValue(0); // the hint picks the first word left: boek
    renderWithApp(<WordSearchPage />);
    await screen.findByRole('region', { name: 'Words to find' });

    await user.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByRole('status')).toHaveTextContent('Hint: boek starts at the flashing letter.');

    const { first, last } = locate('boek');
    await user.click(first);
    await user.click(last);

    expect(within(screen.getByRole('region', { name: 'Gevonden (Found)' })).getByText('with hint')).toBeInTheDocument();
    await vi.waitFor(() => expect(sent).toContainEqual({ url: '/api/pairs/en-GB/nl-NL/words/het-boek/answers', body: { correct: false, text: 'het boek', translation: 'book' } }));
    vi.restoreAllMocks();
  });

  it('hard mode shows only the English and the length', async () => {
    const user = userEvent.setup();
    renderWithApp(<WordSearchPage />);
    const list = await screen.findByRole('region', { name: 'Words to find' });

    await user.click(screen.getByRole('button', { name: 'Hard mode: English only' }));

    expect(within(list).queryByText('huis')).not.toBeInTheDocument();
    expect(within(list).getByText('house')).toBeInTheDocument();
    expect(within(list).getAllByText('4 letters')).toHaveLength(3);
  });
});
