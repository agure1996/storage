import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { audioPrefs } from '@/shared/lib/audioDevices';
import { renderWithApp } from '@/test/render';
import { SettingsPage } from './SettingsPage';

/** Microphone and speakers: choices are kept in this browser and used by every page that listens or speaks. */
describe('SettingsPage', () => {
  afterEach(() => audioPrefs.reset());

  it('shows one section at a time, Appearance first, and switches from the menu', async () => {
    const user = userEvent.setup();
    renderWithApp(<SettingsPage />);

    expect(await screen.findByRole('region', { name: 'Appearance' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Microphone' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Microphone/ }));
    expect(await screen.findByRole('region', { name: 'Microphone' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Appearance' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Microphone/ })).toHaveAttribute('aria-current', 'page');
  });

  it('starts on the system default microphone with all clean-up on', async () => {
    renderWithApp(<SettingsPage />, { route: '/settings?section=microphone' });

    expect(await screen.findByRole('combobox', { name: 'Microphone to use' })).toHaveValue('');
    expect(screen.getByRole('switch', { name: /Noise suppression/ })).toBeChecked();
    expect(screen.getByRole('switch', { name: /Echo cancellation/ })).toBeChecked();
    expect(screen.getByRole('switch', { name: /Automatic volume/ })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Show microphone names' })).toBeInTheDocument();
  });

  it('remembers a clean-up switched off', async () => {
    const user = userEvent.setup();
    renderWithApp(<SettingsPage />, { route: '/settings?section=microphone' });

    await user.click(await screen.findByRole('switch', { name: /Automatic volume/ }));

    expect(audioPrefs.get().autoGainControl).toBe(false);
    expect(JSON.parse(window.localStorage.getItem('wordnomad.audio') ?? '{}')).toMatchObject({ autoGainControl: false });
  });

  it('says so when the browser cannot choose speakers', async () => {
    renderWithApp(<SettingsPage />, { route: '/settings?section=sound' });
    expect(await screen.findByText(/always plays through your system's default speakers/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play a test' })).toBeInTheDocument();
  });
});
