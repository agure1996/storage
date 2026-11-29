import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderWithApp } from '@/test/render';
import { HearAWord } from './HearAWord';

/** The "type something" bar at the top: Arabic can be typed with the English keys or the on-screen keyboard. */
describe('HearAWord', () => {
  afterEach(() => window.localStorage.clear());

  it('has no keyboard button when the language is written in Latin script', async () => {
    window.localStorage.setItem('wordnomad.pair', 'en-GB>nl-NL');
    renderWithApp(<HearAWord />);

    await screen.findByRole('textbox');
    expect(screen.queryByRole('button', { name: 'Arabic keyboard' })).not.toBeInTheDocument();
  });

  it('opens the on-screen Arabic keyboard under the bar and types into the box', async () => {
    window.localStorage.setItem('wordnomad.pair', 'en-GB>ar-SA');
    const user = userEvent.setup();
    renderWithApp(<HearAWord />);

    await user.click(await screen.findByRole('button', { name: 'Arabic keyboard' }));
    const keys = screen.getByRole('group', { name: 'Arabic keyboard' });
    const [firstKey] = within(keys).getAllByRole('button');
    await user.click(firstKey!);

    expect((screen.getByRole('textbox') as HTMLInputElement).value).not.toBe('');
    await user.click(screen.getByRole('button', { name: 'Hide keyboard' }));
    expect(screen.queryByRole('group', { name: 'Arabic keyboard' })).not.toBeInTheDocument();
  });

  it('the English keys type Arabic letters', async () => {
    window.localStorage.setItem('wordnomad.pair', 'en-GB>ar-SA');
    const user = userEvent.setup();
    renderWithApp(<HearAWord />);

    const box = await screen.findByRole('textbox');
    await user.type(box, 'fdj');
    expect(box).toHaveValue('بيت');
  });
});
