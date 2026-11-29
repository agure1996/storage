import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { applyAppearance } from '@/shared/lib/appearance';
import { renderWithApp } from '@/test/render';
import { AppearanceCard } from './AppearanceCard';

beforeEach(() => {
  localStorage.clear();
  applyAppearance();
});

describe('AppearanceCard', () => {
  it('chooses the theme and solid panels, and remembers both', async () => {
    const user = userEvent.setup();
    renderWithApp(<AppearanceCard />);

    expect(await screen.findByRole('radio', { name: 'Auto' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(localStorage.getItem('wordnomad.theme')).toBe('dark');
    expect(screen.getByText(/· Dark$/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Solid' }));
    expect(document.documentElement.dataset.glass).toBe('solid');
    expect(localStorage.getItem('wordnomad.glass')).toBe('reduced');
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
  });
});
