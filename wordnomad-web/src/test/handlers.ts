import { http, HttpResponse } from 'msw';
import { attempts, catalog, claudeUsage, completion, conversationGuide, dialogues, markingReply, reviewReply, listeningDrills, progress, pronunciation, sentenceCheck, sentences, stats, wordBank, words } from './fixtures';

const PAIR = '/api/pairs/en-GB/nl-NL';

/** The fake backend every test starts with. Override per test with server.use(...). */
export const handlers = [
  http.get('*/api/languages', () => HttpResponse.json(catalog)),
  http.get(`*${PAIR}/progress`, () => HttpResponse.json(progress)),
  http.get(`*${PAIR}/words`, () => HttpResponse.json(words)),
  http.get(`*${PAIR}/words/stats`, () => HttpResponse.json(stats)),
  http.get(`*${PAIR}/attempts`, () => HttpResponse.json(attempts)),
  http.get(`*${PAIR}/content/word-bank`, () => HttpResponse.json({ entries: wordBank })),
  http.get(`*${PAIR}/content/sentences`, () => HttpResponse.json({ sentences })),
  http.get(`*${PAIR}/content/pronunciation`, () => HttpResponse.json(pronunciation)),
  http.get(`*${PAIR}/content/dialogues`, () => HttpResponse.json({ dialogues })),
  http.get(`*${PAIR}/content/listening`, () => HttpResponse.json(listeningDrills)),
  http.get(`*${PAIR}/content/conversation`, () => HttpResponse.json(conversationGuide)),
  http.get(`*${PAIR}/conversations`, () => HttpResponse.json([])),
  http.put(`*${PAIR}/conversations/:id`, ({ params }) =>
    HttpResponse.json({ id: String(params.id), scene: 'cafe', answerMode: 'type', speakingLevel: 'A1', startedAt: '2026-10-16T20:30:00Z', averageScore: 4, ended: false }),
  ),
  // Claude through the server (which builds the prompts): a fixed marking and a fixed review. Never the real API.
  http.get('*/api/claude/usage', () => HttpResponse.json(claudeUsage)),
  http.post(`*${PAIR}/conversation-marks`, () => HttpResponse.json(completion(JSON.stringify(markingReply)))),
  http.post(`*${PAIR}/conversation-reviews`, () => HttpResponse.json(completion(JSON.stringify(reviewReply)))),
  http.post(`*${PAIR}/sentence-checks`, async ({ request }) => {
    const { text, model } = (await request.json()) as { text: string; model?: string };
    return HttpResponse.json(sentenceCheck(text.trim(), model));
  }),
  http.post(`*${PAIR}/attempts`, async ({ request }) => HttpResponse.json({ id: 99, attemptedAt: '2026-10-16T20:31:00Z', ...((await request.json()) as object) })),
  http.post(`*${PAIR}/words/:id/answers`, async ({ params, request }) => {
    const body = (await request.json()) as { correct: boolean; text?: string };
    const known = words.find((w) => w.id === params.id);
    return HttpResponse.json({ ...(known ?? words[0]!), id: String(params.id), text: known?.text ?? body.text ?? '' });
  }),
  http.put(`*${PAIR}/words/:id`, async ({ params, request }) => {
    const body = (await request.json()) as { text: string; translation?: string };
    return HttpResponse.json({ ...words[0]!, id: String(params.id), text: body.text, translation: body.translation ?? null, currentScore: 30, band: 'FADING' });
  }),
  // Recorded voices: one recording, so tests can tell a recording from the browser-voice fallback.
  http.get('*/audio/index.js', () => HttpResponse.text('window.AUDIO = {"nl-f|de fiets": "fiets.mp3"};')),
  // Recording on request: off by default (as when edge-tts can't be reached), so the browser voice is used.
  http.post('*/api/speech', () => HttpResponse.json({ status: 503, detail: 'voice service unavailable' }, { status: 503 })),
];
