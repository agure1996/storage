import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speak } from '@/shared/lib/speech';
import { claudeUsage, completion, reviewReply } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { server } from '@/test/server';
import { ConversationPage } from './ConversationPage';

vi.mock('@/shared/lib/speech', async (original) => ({
  ...(await original<typeof import('@/shared/lib/speech')>()),
  speak: vi.fn(() => Promise.resolve()),
  stopSpeaking: vi.fn(),
}));

beforeEach(() => localStorage.clear());
afterEach(() => vi.mocked(speak).mockClear());

const PAIR = '*/api/pairs/en-GB/nl-NL';
const chat = () => screen.findByRole('region', { name: 'Conversation' });

async function sendMessage(user: ReturnType<typeof userEvent.setup>, text: string) {
  const box = within(await chat()).getByRole('textbox', { name: 'Your message' });
  await user.type(box, `${text}{Enter}`);
}

describe('ConversationPage', () => {
  it('marks your message through the server, shows the fix, and the partner answers aloud', async () => {
    const bodies: unknown[] = [];
    const saved: unknown[] = [];
    server.use(
      http.post(`${PAIR}/conversation-marks`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({
          text: JSON.stringify({
            feedback: { score: 4, verdict: 'Good, one small slip', corrected: 'Ik wil een koffie.', natural: 'Een koffie, graag.', issues: [{ type: 'capital', wrong: 'ik', right: 'Ik', why: 'Capitals.' }], good: 'Clear.' },
            reply: { nl: 'Prima! Wilt u er iets bij eten?', en: 'Great!' },
            ended: false,
          }),
          model: 'claude-haiku-4-5-20251001',
          inputTokens: 900,
          outputTokens: 120,
          costUsd: 0.0015,
          monthSpendUsd: 0.12,
          monthlyBudgetUsd: 5,
        });
      }),
      http.put(`${PAIR}/conversations/:id`, async ({ request }) => {
        saved.push(await request.json());
        return HttpResponse.json({ id: 'c1', scene: 'cafe', answerMode: 'type', speakingLevel: 'A1', startedAt: '2026-10-16T20:30:00Z', averageScore: 4, ended: false });
      }),
    );
    const user = userEvent.setup();
    renderWithApp(<ConversationPage />);
    const card = await chat();
    expect(within(card).getByText('Goedemiddag! Wat wilt u drinken?')).toBeInTheDocument();

    await sendMessage(user, 'ik wil een koffie');

    expect(await within(card).findByText('Good, one small slip')).toBeInTheDocument();
    // no prompt leaves the browser: only the scene, the style, the level and the turns (the server builds the prompt)
    expect(bodies[0]).toEqual({
      scene: 'cafe',
      style: 'clear',
      level: 'A1',
      model: 'claude-haiku-4-5-20251001',
      turns: [
        { role: 'them', nl: 'Goedemiddag! Wat wilt u drinken?', style: 'clear' },
        { role: 'you', text: 'ik wil een koffie', voice: false },
      ],
    });
    expect(within(card).getByRole('img', { name: '4 out of 5' })).toBeInTheDocument();
    expect(within(card).getByText('Een koffie, graag.')).toBeInTheDocument();
    expect(within(card).getByText('Capitals', { selector: 'span' })).toBeInTheDocument();
    expect(within(card).getByText('Prima! Wilt u er iets bij eten?')).toBeInTheDocument();
    expect(within(card).getByRole('img', { name: '1 of 8 messages used' })).toBeInTheDocument();
    expect(speak).toHaveBeenLastCalledWith('Prima! Wilt u er iets bij eten?', 'nl-NL', { voice: 'female', rate: 0.95 });
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toMatchObject({ scene: 'cafe', mode: 'type', level: 'A1', ended: false, costUsd: 0.0015 });
    expect(screen.getByRole('region', { name: 'Mistakes this conversation' })).toHaveTextContent('Capitals1');
  });

  it('when Claude isn’t set up on the server, it says so and nothing can be sent', async () => {
    server.use(http.get('*/api/claude/usage', () => HttpResponse.json({ ...claudeUsage, configured: false })));
    renderWithApp(<ConversationPage />);
    const card = await chat();

    expect(await within(card).findByText(/Claude isn't set up on the WordNomad server/)).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('a failed marking can be tried again', async () => {
    let fail = true;
    server.use(
      http.post(`${PAIR}/conversation-marks`, () => {
        if (fail) return HttpResponse.json({ title: 'Too many requests' }, { status: 429 });
        return HttpResponse.json({ text: JSON.stringify({ feedback: { score: 5, verdict: 'Correct and natural', corrected: 'Hallo.', natural: '', issues: [] }, reply: { nl: 'Hoi!', en: 'Hi!' } }), model: 'x', inputTokens: 1, outputTokens: 1, costUsd: 0, monthSpendUsd: 0, monthlyBudgetUsd: 5 });
      }),
    );
    const user = userEvent.setup();
    renderWithApp(<ConversationPage />);
    const card = await chat();

    await sendMessage(user, 'Hallo.');
    expect(await within(card).findByRole('alert')).toHaveTextContent('Claude is getting too many messages');

    fail = false;
    await user.click(within(card).getByRole('button', { name: 'Try again' }));
    expect(await within(card).findByText('Correct and natural')).toBeInTheDocument();
    expect(within(card).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('a request Claude rejects says so, and Anthropic’s own words go to the console', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    server.use(
      http.post(`${PAIR}/conversation-marks`, () =>
        HttpResponse.json({ title: 'Bad Gateway', status: 502, reason: 'rejected', upstreamMessage: "Use 'between_tools'." }, { status: 502 }),
      ),
    );
    const user = userEvent.setup();
    renderWithApp(<ConversationPage />);
    const card = await chat();

    await sendMessage(user, 'Hallo.');

    expect(await within(card).findByRole('alert')).toHaveTextContent("Claude won't take this request");
    expect(warn).toHaveBeenCalledWith('Claude said:', "Use 'between_tools'.");
    warn.mockRestore();
  });

  it('a cut-off answer is called cut off and not asked for twice', async () => {
    let calls = 0;
    server.use(
      http.post(`${PAIR}/conversation-marks`, () => {
        calls += 1;
        return HttpResponse.json({ text: '{"feedback":{"sc', stopReason: 'max_tokens', model: 'x', inputTokens: 1, outputTokens: 800, costUsd: 0.004, monthSpendUsd: 0.1, monthlyBudgetUsd: 5 });
      }),
    );
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const user = userEvent.setup();
    renderWithApp(<ConversationPage />);
    const card = await chat();

    await sendMessage(user, 'Hallo.');

    expect(await within(card).findByRole('alert')).toHaveTextContent('was cut off');
    expect(calls).toBe(1);
    warn.mockRestore();
  });

  it('End & review asks for a review and replays the conversation corrected', async () => {
    const reviewed: { scene: string; turns: { role: string; feedback?: { corrected: string } }[] }[] = [];
    server.use(
      http.post(`${PAIR}/conversation-reviews`, async ({ request }) => {
        reviewed.push((await request.json()) as (typeof reviewed)[number]);
        return HttpResponse.json(completion(JSON.stringify(reviewReply)));
      }),
    );
    const user = userEvent.setup();
    renderWithApp(<ConversationPage />);
    const card = await chat();
    expect(within(card).getByRole('button', { name: 'End & review' })).toBeDisabled();

    await sendMessage(user, 'ik wil een koffie');
    await within(card).findByText('Good, one small slip');
    await sendMessage(user, 'ja graag');
    await waitFor(() => expect(within(card).getAllByText('Good, one small slip')).toHaveLength(2));

    await user.click(within(card).getByRole('button', { name: 'End & review' }));

    const review = await within(card).findByRole('region', { name: 'Review' });
    expect(within(review).getByRole('heading', { name: reviewReply.headline })).toBeInTheDocument();
    expect(within(review).getByText('Goal reached')).toBeInTheDocument();
    expect(within(review).getByText('4.0')).toBeInTheDocument();
    // the review gets the turns with their markings, never a prompt
    expect(reviewed[0]?.scene).toBe('cafe');
    expect(reviewed[0]?.turns.filter((t) => t.role === 'you').map((t) => t.feedback?.corrected)).toEqual(['Ik wil een koffie.', 'Ik wil een koffie.']);
    expect(within(card).queryByRole('textbox', { name: 'Your message' })).not.toBeInTheDocument();

    vi.mocked(speak).mockClear();
    await user.click(within(review).getByRole('button', { name: '▶ Play conversation, corrected' }));
    await waitFor(() => expect(speak).toHaveBeenCalledTimes(5), { timeout: 4000 });
    expect(speak).toHaveBeenNthCalledWith(2, 'Een koffie, graag.', 'nl-NL', { voice: 'male', rate: 0.95 });
  });

  it('a past conversation opens from the history, read-only, with its review', async () => {
    const past = {
      id: 'c-old',
      date: Date.parse('2026-10-14T19:00:00Z'),
      scene: 'intro',
      level: 'A1',
      mode: 'voice',
      turns: [
        { role: 'them', nl: 'Hoi! Ik ben Jeroen. Hoe heet jij?', en: "Hi! I'm Jeroen." },
        { role: 'you', text: 'ik pen tom', voice: true, fb: { score: 3, verdict: 'Understandable', corrected: 'Ik ben Tom.', natural: '', issues: [{ type: 'pronunciation', wrong: 'pen', right: 'ben', why: 'b, not p.' }], good: '' } },
      ],
      tally: { pronunciation: 1 },
      ended: true,
      review: reviewReply,
    };
    server.use(
      http.get(`${PAIR}/conversations`, () =>
        HttpResponse.json([{ id: 'c-old', scene: 'intro', answerMode: 'voice', speakingLevel: 'A1', startedAt: '2026-10-14T19:00:00Z', averageScore: 3, ended: true }]),
      ),
      http.get(`${PAIR}/conversations/c-old`, () => HttpResponse.json(past)),
    );
    const user = userEvent.setup();
    renderWithApp(<ConversationPage />);
    const history = await screen.findByRole('region', { name: 'Past conversations' });

    await user.click(await within(history).findByRole('button', { name: /Jezelf voorstellen · voice/ }));

    const card = await chat();
    expect(await within(card).findByText('ik pen tom')).toBeInTheDocument();
    expect(within(card).getByText('Jeroen')).toBeInTheDocument();
    expect(within(card).getByText('Pronunciation', { selector: 'span' })).toBeInTheDocument();
    expect(within(card).queryByRole('textbox', { name: 'Your message' })).not.toBeInTheDocument();

    await user.click(within(card).getByRole('button', { name: 'Back to current conversation' }));
    expect(within(card).getByText('Sanne')).toBeInTheDocument();
  });
});
