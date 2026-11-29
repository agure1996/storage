import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderWithApp } from '@/test/render';
import { AppShell } from './AppShell';

beforeEach(() => localStorage.clear());

describe('AppShell courses', () => {
  it('shows each course as its flag, named for screen readers, switches course, and opens Arabic script options', async () => {
    const user = userEvent.setup();
    renderWithApp(<AppShell />);

    const dutch = await screen.findByRole('button', { name: 'Nederlands, from English' });
    const arabic = screen.getByRole('button', { name: 'العربية, from English' });
    expect(dutch).toHaveTextContent('🇳🇱');
    expect(dutch).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: /script and dialect/ })).not.toBeInTheDocument();

    await user.click(arabic);
    expect(arabic).toHaveAttribute('aria-pressed', 'true');
    const options = await screen.findByRole('button', { name: /script and dialect/ });
    expect(options).toHaveAttribute('aria-expanded', 'false');
    await user.click(options);
    // the dialect switch: flags with their names, and MSA
    expect(await screen.findByRole('radio', { name: 'Egyptian' })).toHaveTextContent('🇪🇬');
    expect(screen.getByRole('radio', { name: 'Khaleeji' })).toHaveTextContent('🇦🇪');
    expect(screen.getByRole('radio', { name: 'MSA' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('radio', { name: 'MSA' })).not.toBeInTheDocument();
  });

  it('names each page in the course language, with its meaning for screen readers', async () => {
    renderWithApp(<AppShell />);
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(nav).toHaveTextContent('Uitspraak');
    expect(screen.getByRole('link', { name: 'Uitspraak (Pronunciation)' })).toHaveAttribute('title', 'Pronunciation');
  });
});

describe('AppShell on a phone', () => {
  it('opens the rest of the pages from "More", which says whether it is open', async () => {
    const user = userEvent.setup();
    renderWithApp(<AppShell />);

    const more = await screen.findByRole('button', { name: 'More' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await user.click(more);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveAttribute('data-open', 'true');

    await user.keyboard('{Escape}');
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveAttribute('data-open', 'false');
    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('AppShell direction', () => {
  it('takes the direction from the interface language (your mother tongue), not the course', async () => {
    const user = userEvent.setup();
    renderWithApp(<AppShell />);

    await screen.findByRole('button', { name: 'Nederlands, from English' });
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en-GB');
    // An Arabic course with an English interface stays left to right; its words carry their own direction.
    await user.click(screen.getByRole('button', { name: 'العربية, from English' }));
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('takes you to Today from the logo', async () => {
    renderWithApp(<AppShell />);
    expect(await screen.findByRole('link', { name: 'WordNomad, Today' })).toHaveAttribute('href', '/today');
  });
});
