import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Schemas } from '@/shared/api/client';
import { NOW } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { ScriptSettings } from '@/features/language';
import { WordsPage } from './WordsPage';

const AR = '*/api/pairs/en-GB/ar-SA';

const arabicBank: Schemas['WordBankEntry'][] = [
  { rank: 1, text: 'بَيْت', translation: 'house', article: 'NONE', transliteration: 'bayt', dialect: 'بِيت', dialectTransliteration: 'bēt' },
  { rank: 2, text: 'كِتَاب', translation: 'book', article: 'NONE', transliteration: 'kitāb' },
  { rank: 3, text: 'مَاذَا', translation: 'what', article: 'NONE', transliteration: 'mādhā', dialect: 'شُو', dialectTransliteration: 'shū' },
];

/** The Arabic course: Arabic text runs right to left inside the English page, with its Khaleeji form beside it. */
describe('WordsPage in Arabic', () => {
  beforeEach(() => {
    window.localStorage.setItem('wordnomad.pair', 'en-GB>ar-SA');
    server.use(
      http.get(`${AR}/words`, () => HttpResponse.json([])),
      http.get(`${AR}/words/stats`, () => HttpResponse.json({ strong: 0, ok: 0, fading: 0, lost: 0, known: 0, total: 0 })),
      http.get(`${AR}/content/word-bank`, () => HttpResponse.json({ entries: arabicBank })),
    );
  });

  it('the subtitle is in Arabic (written right to left by its lang), with the English line under it', async () => {
    renderWithApp(<WordsPage now={NOW} />);

    const subtitle = await screen.findByText(/^عَشْرُ كَلِمَاتٍ/);
    expect(subtitle).toHaveAttribute('lang', 'ar-SA');
    expect(subtitle.nextElementSibling).toHaveTextContent(/\S/);
  });

  it('the dictionary has no article filters and shows Khaleeji first, with MSA under it', async () => {
    renderWithApp(<WordsPage now={NOW} />);

    const dictionary = await screen.findByRole('region', { name: /Dictionary/ });
    expect(within(dictionary).queryByRole('radio', { name: /de/ })).not.toBeInTheDocument();
    expect(within(dictionary).getByText('بِيت')).toHaveAttribute('lang', 'ar-AE');
    expect(within(dictionary).getByText('بَيْت')).toHaveAttribute('lang', 'ar-SA');
    expect(within(dictionary).getByRole('button', { name: 'Hear in MSA: بَيْت' })).toBeInTheDocument();
    // the speaker plays the main form, Khaleeji
    expect(within(dictionary).getByRole('button', { name: 'Hear: بِيت' })).toBeInTheDocument();
    // a word that's the same in both has no second line
    expect(within(dictionary).getByText('كِتَاب')).toHaveAttribute('lang', 'ar-SA');
  });

  it('switching the main form to MSA puts MSA first and Khaleeji under it', async () => {
    const { scriptPrefs } = await import('@/features/language/model/scriptPrefs');
    scriptPrefs.set({ main: 'standard' });
    renderWithApp(<WordsPage now={NOW} />);

    const dictionary = await screen.findByRole('region', { name: /Dictionary/ });
    expect(within(dictionary).getByRole('button', { name: 'Hear: بَيْت' })).toBeInTheDocument();
    expect(within(dictionary).getByRole('button', { name: 'Hear in Khaleeji: بِيت' })).toBeInTheDocument();
    scriptPrefs.set({ main: 'dialect' });
  });

  it('picking Egyptian in the sidebar asks for the Egyptian forms and shows them first', async () => {
    const { scriptPrefs } = await import('@/features/language/model/scriptPrefs');
    const asked: (string | null)[] = [];
    server.use(
      http.get(`${AR}/content/word-bank`, ({ request }) => {
        const dialect = new URL(request.url).searchParams.get('dialect');
        asked.push(dialect);
        const egyptian = dialect === 'ar-EG';
        return HttpResponse.json({
          entries: [{ rank: 1, text: 'مَاذَا', translation: 'what', article: 'NONE', transliteration: 'mādhā', dialect: egyptian ? 'إِيه' : 'شُو', dialectTransliteration: egyptian ? 'ēh' : 'shū' }],
        });
      }),
    );
    const user = userEvent.setup();
    renderWithApp(
      <>
        <ScriptSettings />
        <WordsPage now={NOW} />
      </>,
    );

    const dictionary = await screen.findByRole('region', { name: /Dictionary/ });
    expect(await within(dictionary).findByRole('button', { name: 'Hear: شُو' })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Egyptian' }));

    expect(await within(dictionary).findByRole('button', { name: 'Hear: إِيه' })).toBeInTheDocument();
    expect(within(dictionary).getByText('إِيه')).toHaveAttribute('lang', 'ar-EG');
    expect(asked).toEqual(['ar-AE', 'ar-EG']);
    expect(scriptPrefs.get()).toMatchObject({ main: 'dialect', dialectLocale: 'ar-EG' });
    scriptPrefs.set({ dialectLocale: null });
  });

  it('turning vowel marks off strips them everywhere', async () => {
    const { scriptPrefs } = await import('@/features/language/model/scriptPrefs');
    scriptPrefs.set({ vowels: false });
    renderWithApp(<WordsPage now={NOW} />);

    const dictionary = await screen.findByRole('region', { name: /Dictionary/ });
    expect(within(dictionary).getByText('كتاب')).toHaveAttribute('lang', 'ar-SA');
    expect(within(dictionary).queryByText('كِتَاب')).not.toBeInTheDocument();
    scriptPrefs.set({ vowels: true });
  });

  it('an English keyboard types Arabic in the word box, and the on-screen keys type at the caret', async () => {
    const user = userEvent.setup();
    renderWithApp(<WordsPage now={NOW} />);

    const box = await screen.findByRole('textbox', { name: 'Arabic word' });
    await user.type(box, 'fdj');
    expect(box).toHaveValue('بيت');

    const form = box.closest('form') as HTMLElement;
    await user.click(within(form).getByRole('button', { name: /Arabic keyboard/ }));
    await user.click(within(form).getByRole('button', { name: 'ك' }));
    expect(box).toHaveValue('بيتك');
    await user.click(within(form).getByRole('button', { name: 'Delete' }));
    expect(box).toHaveValue('بيت');
  });
});
