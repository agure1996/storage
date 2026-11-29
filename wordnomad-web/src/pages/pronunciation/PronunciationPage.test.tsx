import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speak } from '@/shared/lib/speech';
import { sentenceCheck } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { PronunciationPage } from './PronunciationPage';

// Speech is the browser's job; here we only check what the page asks it to say, and how.
vi.mock('@/shared/lib/speech', async (original) => ({
  ...(await original<typeof import('@/shared/lib/speech')>()),
  speak: vi.fn(() => Promise.resolve()),
  stopSpeaking: vi.fn(),
}));

beforeEach(() => localStorage.clear());
afterEach(() => vi.mocked(speak).mockClear());

const box = () => screen.findByRole('textbox', { name: 'Text in Dutch' });

describe('PronunciationPage', () => {
  it('starts with the first lesson phrase and plays it at the chosen speed and voice', async () => {
    const user = userEvent.setup();
    renderWithApp(<PronunciationPage />);

    expect(await box()).toHaveValue('Waar werk je?');
    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(speak).toHaveBeenLastCalledWith('Waar werk je?', 'nl-NL', { voice: 'female', rate: 0.9 });

    await user.click(screen.getByRole('radio', { name: 'Man' }));
    await user.click(screen.getByRole('button', { name: 'Slow' }));
    expect(speak).toHaveBeenLastCalledWith('Waar werk je?', 'nl-NL', { voice: 'male', rate: 0.55 });
  });

  it('a tapped word plays alone, never faster than 0.75', async () => {
    const user = userEvent.setup();
    renderWithApp(<PronunciationPage />);
    await box();

    await user.click(screen.getByRole('button', { name: 'werk' }));

    expect(speak).toHaveBeenLastCalledWith('werk', 'nl-NL', { voice: 'female', rate: 0.75 });
  });

  it('repeat ×3 says the text three times', async () => {
    const user = userEvent.setup();
    renderWithApp(<PronunciationPage />);
    await box();

    await user.click(screen.getByRole('button', { name: 'Repeat ×3' }));

    await waitFor(() => expect(speak).toHaveBeenCalledTimes(3), { timeout: 5000 });
  });

  it('a lesson phrase goes in the box and plays; Save keeps it, Remove drops it', async () => {
    const user = userEvent.setup();
    renderWithApp(<PronunciationPage />);
    await box();

    await user.click(screen.getByRole('button', { name: 'Heeft u een menu?' }));
    expect(await box()).toHaveValue('Heeft u een menu?');
    expect(speak).toHaveBeenLastCalledWith('Heeft u een menu?', 'nl-NL', expect.anything());

    await user.click(screen.getByRole('button', { name: 'Save' }));
    const saved = screen.getByRole('list', { name: 'Saved' });
    expect(within(saved).getByRole('button', { name: 'Heeft u een menu?' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('wordnomad.pronunciation.saved.en-GB>nl-NL') ?? '[]')).toEqual(['Heeft u een menu?']);

    await user.click(screen.getByRole('button', { name: 'Remove Heeft u een menu?' }));
    expect(screen.getByText(/Nothing saved yet/)).toBeInTheDocument();
  });

  it('verb forms play with their pronoun; Past switches the table', async () => {
    const user = userEvent.setup();
    renderWithApp(<PronunciationPage />);
    await box();

    await user.click(screen.getByRole('button', { name: 'Hear jij bent' }));
    expect(speak).toHaveBeenLastCalledWith('jij bent', 'nl-NL', { voice: 'female', rate: 0.75 });

    await user.click(screen.getByRole('radio', { name: 'Past' }));
    expect(screen.getByRole('button', { name: 'Hear jij werkte' })).toBeInTheDocument();
    expect(screen.getByText('Two forms only.')).toBeInTheDocument();
  });

  it('vowels come with an example word to hear, or a dash when there is none', async () => {
    renderWithApp(<PronunciationPage />);
    const vowels = await screen.findByRole('region', { name: 'Klinkers: every vowel sound' });

    expect(within(vowels).getByRole('button', { name: 'Hear huis' })).toBeInTheDocument();
    expect(within(vowels).getByRole('row', { name: /ae/ })).toHaveTextContent('—');
  });

  it('explains when the browser cannot listen', async () => {
    renderWithApp(<PronunciationPage />);
    expect(await screen.findByText(/can't listen to your voice/)).toBeInTheDocument();
  });

  describe('the sentence check', () => {
    const PAIR = '*/api/pairs/en-GB/nl-NL';

    /** Counts the checks the page sends, and what was in them. */
    function countChecks() {
      const bodies: { text: string; model?: string; dialect?: string }[] = [];
      server.use(
        http.post(`${PAIR}/sentence-checks`, async ({ request }) => {
          const body = (await request.json()) as { text: string; model?: string };
          bodies.push(body);
          return HttpResponse.json(sentenceCheck(body.text.trim(), body.model));
        }),
      );
      return bodies;
    }

    async function typeAndCheck(user: ReturnType<typeof userEvent.setup>, text: string) {
      const textBox = await box();
      await user.clear(textBox);
      await user.type(textBox, text);
      await user.click(screen.getByRole('button', { name: 'Play and check' }));
    }

    it('the small ▶ plays the text and checks it: the fix, why, the translation behind a tap, the words', async () => {
      const bodies = countChecks();
      const user = userEvent.setup();
      renderWithApp(<PronunciationPage />);

      await typeAndCheck(user, 'ik ben toe aan koffie');

      expect(speak).toHaveBeenLastCalledWith('ik ben toe aan koffie', 'nl-NL', expect.anything());
      const check = screen.getByRole('region', { name: 'Check' });
      expect(await within(check).findByText('Better')).toBeInTheDocument();
      expect(within(check).getByText('A sentence starts with a capital and ends with a full stop.')).toBeInTheDocument();
      // what changed is marked: your "ik" struck out, the capital "Ik" added
      expect(within(check).getByText('ik', { selector: 'del' })).toBeInTheDocument();
      expect(within(check).getByText('Ik', { selector: 'ins' })).toBeInTheDocument();
      expect(bodies).toEqual([{ text: 'ik ben toe aan koffie', model: 'claude-haiku-4-5-20251001' }]);

      // the translation waits until asked for, so you guess first
      expect(within(check).queryByText("I'm ready for a coffee.")).not.toBeInTheDocument();
      await user.click(within(check).getByRole('button', { name: 'Show translation' }));
      expect(within(check).getByText("I'm ready for a coffee.")).toBeInTheDocument();

      await user.click(within(check).getByRole('button', { name: 'Hear the corrected text' }));
      expect(speak).toHaveBeenLastCalledWith('Ik ben toe aan koffie.', 'nl-NL', expect.anything());

      expect(within(check).getByText('This check cost $0.0021.')).toBeInTheDocument();
    });

    it('a word from the check goes to your list in one click', async () => {
      const added: { id: string; body: unknown }[] = [];
      server.use(
        http.put(`${PAIR}/words/:id`, async ({ params, request }) => {
          added.push({ id: String(params.id), body: await request.json() });
          return HttpResponse.json({ id: String(params.id), text: 'toe aan', translation: 'ready for', currentScore: 30, band: 'FADING' });
        }),
      );
      const user = userEvent.setup();
      renderWithApp(<PronunciationPage />);

      await typeAndCheck(user, 'ik ben toe aan koffie');
      await user.click(await screen.findByRole('button', { name: 'Add toe aan to my words' }));

      expect(await screen.findByRole('button', { name: 'Added ✓' })).toBeDisabled();
      expect(added).toEqual([{ id: 'toe-aan', body: { text: 'toe aan', translation: 'ready for' } }]);
    });

    it('once there is a correction, Say it compares your speech with the corrected text', async () => {
      countChecks();
      const user = userEvent.setup();
      renderWithApp(<PronunciationPage />);

      await typeAndCheck(user, 'ik ben toe aan koffie');

      expect(await screen.findByRole('heading', { name: 'Say the corrected text' })).toBeInTheDocument();
      await user.type(await box(), '!');
      expect(screen.getByRole('heading', { name: 'Say it' })).toBeInTheDocument();
    });

    it('the same sentence again costs nothing: it is not sent twice', async () => {
      const bodies = countChecks();
      const user = userEvent.setup();
      renderWithApp(<PronunciationPage />);

      await typeAndCheck(user, 'ik ben toe aan koffie');
      await screen.findByText('Better');
      await user.click(screen.getByRole('button', { name: 'Play and check' }));
      await screen.findByText('Better');

      expect(bodies).toHaveLength(1);
      expect(speak).toHaveBeenCalledTimes(2);
    });

    it('a single word is not sent', async () => {
      const bodies = countChecks();
      const user = userEvent.setup();
      renderWithApp(<PronunciationPage />);

      await typeAndCheck(user, 'koffie');

      expect(screen.getByText(/Checks need two words or more/)).toBeInTheDocument();
      expect(bodies).toHaveLength(0);
    });

    it('Sonnet can check instead, and the choice is remembered', async () => {
      const bodies = countChecks();
      const user = userEvent.setup();
      renderWithApp(<PronunciationPage />);
      await box();

      await user.click(screen.getByRole('radio', { name: 'Sonnet · sharper' }));
      await typeAndCheck(user, 'ik ben toe aan koffie');
      await screen.findByText('Better');

      expect(bodies[0]?.model).toBe('claude-sonnet-5-5');
      expect(localStorage.getItem('wordnomad.pronunciation.model')).toBe('claude-sonnet-5-5');
    });

    it('says why a check failed, and Try again asks again', async () => {
      let fail = true;
      server.use(
        http.post(`${PAIR}/sentence-checks`, () =>
          fail
            ? HttpResponse.json({ title: 'Too Many Requests', status: 429, reason: 'tooFast' }, { status: 429 })
            : HttpResponse.json(sentenceCheck('ik ben toe aan koffie')),
        ),
      );
      const user = userEvent.setup();
      renderWithApp(<PronunciationPage />);

      await typeAndCheck(user, 'ik ben toe aan koffie');
      expect(await screen.findByRole('alert')).toHaveTextContent("That's a lot of Claude calls in a minute");

      fail = false;
      await user.click(screen.getByRole('button', { name: 'Try again' }));
      expect(await screen.findByText('Better')).toBeInTheDocument();
    });
  });
});

