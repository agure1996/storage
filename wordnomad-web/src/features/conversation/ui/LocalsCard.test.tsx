import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithApp } from '@/test/render';
import type { SpeechProfile } from '../model/localSpeech';
import { LocalsCard } from './LocalsCard';

const egyptian: SpeechProfile = {
  dialect: 'ar-EG',
  summary: 'Cairo Arabic, fast and playful.',
  habits: ['Replies outdo the greeting.'],
  sections: [
    { id: 'greetings', title: 'Greetings and their replies', phrases: [{ text: 'صباح الخير', transliteration: 'ṣabāḥ il-khēr', meaning: 'Good morning', reply: 'صباح النور', replyTransliteration: 'ṣabāḥ in-nūr', note: 'Friends say صباح الفل.' }] },
  ],
};

/** "How locals say it": a dialect's habits and phrases, each with the reply locals expect and a play button. */
describe('LocalsCard', () => {
  it('shows the phrases of the dialect, with their replies, playable in that dialect', async () => {
    window.localStorage.setItem('wordnomad.pair', 'en-GB>ar-SA');
    const user = userEvent.setup();
    renderWithApp(<LocalsCard profile={egyptian} />);

    const card = await screen.findByRole('region', { name: 'How locals say it in Egyptian' });
    expect(within(card).getByText('Cairo Arabic, fast and playful.')).toBeInTheDocument();
    await user.click(within(card).getByText('Greetings and their replies'));
    expect(within(card).getByText('صباح الخير')).toHaveAttribute('lang', 'ar-EG');
    expect(within(card).getByText('صباح النور')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Hear: صباح النور' })).toBeInTheDocument();
    expect(within(card).getByText('Friends say صباح الفل.')).toBeInTheDocument();
  });

  it('shows nothing for a language without a profile', async () => {
    renderWithApp(<LocalsCard profile={undefined} />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('region', { name: /How locals say it/ })).not.toBeInTheDocument();
  });
});
