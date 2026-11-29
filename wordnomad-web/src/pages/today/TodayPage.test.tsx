import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { NOW } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { TodayPage } from './TodayPage';

describe('TodayPage', () => {
  it('greets in Dutch and builds the session from real progress', async () => {
    renderWithApp(<TodayPage now={NOW} />);

    expect(await screen.findByRole('heading', { name: 'Goedenavond' })).toBeInTheDocument();
    // one number for fading words everywhere: the stats say 12
    expect(await screen.findByText('Rescue 12 fading words')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Rescue 12 fading words/ })).toHaveTextContent('eigenlijk, misschien, de rekening and 9 more');
    expect(screen.getByText("Tonight's session takes about 25 minutes. 12 words need you first.")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Slipping/ })).toHaveAttribute('href', '/words?band=fading');
    expect(screen.getByRole('link', { name: /^Say it/ })).toHaveAttribute('href', '/pronunciation');
    expect(screen.getByRole('link', { name: /Dictation words at 70%/ })).toHaveAttribute('href', '/practice');
    expect(screen.getByRole('img', { name: "Tonight's 25 minutes, step by step" })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /213 words: 96 strong/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start session' })).toHaveAttribute('href', '/words');
    expect(screen.getByText('of the way to A1.2')).toBeInTheDocument();
  });

  it('explains what to do when the server is down', async () => {
    server.use(http.get('*/api/pairs/en-GB/nl-NL/progress', () => HttpResponse.json({ detail: 'boom' }, { status: 500 })));

    renderWithApp(<TodayPage now={NOW} />);

    expect(await screen.findByRole('alert')).toHaveTextContent("The WordNomad server isn't responding");
    // the greeting stays: the error sits inside the page, not instead of it
    expect(screen.getByRole('heading', { name: 'Goedenavond' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
