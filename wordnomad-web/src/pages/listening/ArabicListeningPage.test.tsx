import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Schemas } from '@/shared/api/client';
import { progress } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { ListeningPage } from './ListeningPage';

vi.mock('@/shared/lib/speech', async (original) => ({
  ...(await original<typeof import('@/shared/lib/speech')>()),
  speak: vi.fn(() => Promise.resolve()),
  stopSpeaking: vi.fn(),
}));

const AR = '*/api/pairs/en-GB/ar-SA';
const notWritten = () => HttpResponse.json({ status: 404, detail: 'Not written for this pair' }, { status: 404 });

const greeting: Schemas['Dialogue'] = {
  id: 'a1-salam',
  level: 'A1',
  title: 'التَّحِيَّة',
  translation: 'Greeting',
  speakers: [
    { name: 'سارة', voice: 'FEMALE' },
    { name: 'خالد', voice: 'MALE' },
  ],
  lines: [
    { speaker: 0, text: 'مَرْحَبًا، كَيْفَ حَالُكَ؟', translation: 'Hello, how are you?', transliteration: 'marḥaban, kayfa ḥāluk?', dialect: 'هَلَا، شْلُونَك؟' },
    { speaker: 1, text: 'بِخَيْرٍ، شُكْرًا.', translation: 'Fine, thanks.', transliteration: 'bikhayr, shukran.', dialect: 'زِين، مَشْكُور.' },
  ],
  questions: [{ question: 'How is Khalid?', options: ['Fine', 'Tired'], answer: 0 }],
};

/** A pair without listening drills or a vowel guide (Arabic) still gets its dialogues. */
describe('ListeningPage in Arabic', () => {
  beforeEach(() => {
    localStorage.setItem('wordnomad.pair', 'en-GB>ar-SA');
    server.use(
      http.get(`${AR}/content/dialogues`, () => HttpResponse.json({ dialogues: [greeting] })),
      http.get(`${AR}/content/listening`, notWritten),
      http.get(`${AR}/content/pronunciation`, notWritten),
      http.get(`${AR}/content/word-bank`, () => HttpResponse.json({ entries: [] })),
      http.get(`${AR}/words`, () => HttpResponse.json([])),
      http.get(`${AR}/progress`, () => HttpResponse.json(progress)),
    );
  });

  it('shows the dialogue and leaves out the drills that are not written for Arabic', async () => {
    renderWithApp(<ListeningPage />);

    const card = await screen.findByRole('region', { name: 'Dialogue' });
    expect(within(card).getByText('التَّحِيَّة')).toHaveAttribute('lang', 'ar-SA');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /number/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /vowel/i })).not.toBeInTheDocument();
  });

  it('switches the open dialogue to the chosen dialect without losing your place', async () => {
    const user = userEvent.setup();
    const { scriptPrefs } = await import('@/features/language/model/scriptPrefs');
    // The server answers ?dialect=ar-EG with the Egyptian forms in the dialect field.
    const egyptian = { ...greeting, lines: greeting.lines.map((l, i) => ({ ...l, dialect: ['أَهْلًا، إِزَّيَّك؟', 'كْوَيِّس، شُكْرًا.'][i] })) };
    server.use(http.get(`${AR}/content/dialogues`, ({ request }) => HttpResponse.json({ dialogues: [new URL(request.url).searchParams.get('dialect') === 'ar-EG' ? egyptian : greeting] })));
    renderWithApp(<ListeningPage />);

    const card = await screen.findByRole('region', { name: 'Dialogue' });
    await user.click(within(card).getByRole('checkbox', { name: /Listen first/ }));
    expect(within(card).getByText('هَلَا، شْلُونَك؟')).toBeInTheDocument();

    act(() => scriptPrefs.set({ dialectLocale: 'ar-EG' }));
    expect(await within(card).findByText('أَهْلًا، إِزَّيَّك؟')).toBeInTheDocument();
    expect(within(card).queryByText('هَلَا، شْلُونَك؟')).not.toBeInTheDocument();
    act(() => scriptPrefs.set({ dialectLocale: null }));
  });
});
