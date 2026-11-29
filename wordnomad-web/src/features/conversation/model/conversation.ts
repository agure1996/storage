import type { Schemas } from '@/shared/api/client';

/**
 * A practice conversation, exactly as it is saved on the server (PUT /conversations/{id}).
 * The server indexes a few of these fields (id, scene, mode, level, date, ended, turns[].fb.score),
 * so keep their names when changing this shape. Everything else is the page's own business.
 */
export interface Conversation {
  id: string;
  /** When it started, epoch ms. */
  date: number;
  scene: string;
  level: SpeakingLevel;
  mode: AnswerMode;
  turns: Turn[];
  /** Mistake type → how many times it came up. */
  tally: Record<string, number>;
  ended: boolean;
  review: Review | null;
  /** What marking and the review cost, in US dollars (an estimate from token counts). */
  costUsd: number;
}

export type Scene = Schemas['ConversationScene'];
export type TalkStyle = Schemas['TalkStyle'];
export type AnswerMode = 'type' | 'voice';
export type SpeakingLevel = 'A1' | 'A2';
export const LEVELS: SpeakingLevel[] = ['A1', 'A2'];
export const MODES: AnswerMode[] = ['type', 'voice'];

/** You get this many messages; the partner wraps up near the end. */
export const MAX_MESSAGES = 8;
/** End & review needs at least this many of your messages. */
export const MIN_TO_REVIEW = 2;

export interface PartnerTurn {
  role: 'them';
  nl: string;
  en: string;
  showEn?: boolean;
  /** Voice mode hides the partner's text until you ask for it. */
  shown?: boolean;
  /** The speaking style this line was said in (a TalkStyle id), so a switch mid-conversation can be seen and acted on. */
  style?: string;
}

export interface LearnerTurn {
  role: 'you';
  text: string;
  /** Spoken (a voice note), as the speech recogniser heard it. */
  voice: boolean;
  /** The recogniser's other guesses for the same speech, best first. */
  alts?: string[] | null;
  fb?: Feedback;
  error?: ClaudeProblem;
}

export type Turn = PartnerTurn | LearnerTurn;

export interface Issue {
  /** word order, verb, spelling, de/het, word choice, english, pronunciation, capital or other (see ui/issueTypes.ts). */
  type: string;
  wrong: string;
  right: string;
  why: string;
}

export interface Feedback {
  /** 1-5; 0 when you wrote English or asked how to say something. */
  score: number;
  verdict: string;
  corrected: string;
  natural: string;
  issues: Issue[];
  good: string;
}

export interface Review {
  headline: string;
  summary: string;
  goalMet: boolean;
  level: string;
  strengths: string[];
  patterns: { title: string; rule: string; drills: string[] }[];
}

/** Why a call to Claude didn't work, as a code the page turns into words. */
export type ClaudeProblem =
  | 'notConfigured'
  | 'rateLimited'
  | 'budgetUsed'
  | 'keyRefused'
  | 'noCredit'
  | 'rejected'
  | 'overloaded'
  | 'unreachable'
  | 'cutOff'
  | 'tooFast'
  | 'upstream'
  | 'offline'
  | 'garbled'
  | 'refused';

/** A new conversation in a scene: the partner has already said the opening line. */
export function startConversation(scene: Scene, level: SpeakingLevel, mode: AnswerMode, now: number, style?: string): Conversation {
  return {
    id: `c${now}`,
    date: now,
    scene: scene.id,
    level,
    mode,
    turns: [{ role: 'them', nl: scene.openingLine, en: scene.openingTranslation, ...(style ? { style } : {}) }],
    tally: {},
    ended: false,
    review: null,
    costUsd: 0,
  };
}

export function yourMessages(conversation: Conversation): number {
  return conversation.turns.filter((t) => t.role === 'you').length;
}

/** Average of your scored messages (English questions score 0 and don't count); 0 when nothing is scored yet. */
export function averageScore(conversation: Pick<Conversation, 'turns'>): number {
  const scores = conversation.turns.flatMap((t) => (t.role === 'you' && t.fb && t.fb.score > 0 ? [t.fb.score] : []));
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
}

export function mistakeCount(conversation: Conversation): number {
  return Object.values(conversation.tally).reduce((a, b) => a + b, 0);
}

/** Adds your message. */
export function withMessage(conversation: Conversation, text: string, voice: boolean, alts: string[] | null): Conversation {
  return { ...conversation, turns: [...conversation.turns, { role: 'you', text, voice, alts }] };
}

/**
 * Applies Claude's marking of message `index`: its feedback, the mistakes added to the tally, the partner's reply,
 * and the cost. `ended` comes from Claude, or from running out of messages.
 */
export function withMarking(conversation: Conversation, index: number, feedback: Feedback, reply: { nl: string; en: string }, ended: boolean, costUsd: number, style?: string): Conversation {
  const tally = { ...conversation.tally };
  feedback.issues.forEach((issue) => {
    tally[issue.type] = (tally[issue.type] ?? 0) + 1;
  });
  const turns = conversation.turns.map((t, i) => (i === index && t.role === 'you' ? { role: t.role, text: t.text, voice: t.voice, alts: t.alts, fb: feedback } : t));
  const next = { ...conversation, tally, turns: [...turns, { role: 'them' as const, nl: reply.nl, en: reply.en, ...(style ? { style } : {}) }], costUsd: conversation.costUsd + costUsd };
  return { ...next, ended: ended || yourMessages(next) >= MAX_MESSAGES };
}

export function withError(conversation: Conversation, index: number, error: ClaudeProblem): Conversation {
  return { ...conversation, turns: conversation.turns.map((t, i) => (i === index && t.role === 'you' ? { ...t, error } : t)) };
}

/** Changes one partner turn (show its English, reveal its text). */
export function withPartnerTurn(conversation: Conversation, index: number, change: Partial<Pick<PartnerTurn, 'showEn' | 'shown'>>): Conversation {
  return { ...conversation, turns: conversation.turns.map((t, i) => (i === index && t.role === 'them' ? { ...t, ...change } : t)) };
}

/** Light check of a conversation loaded from the server or browser storage, so a broken one is ignored, not crashed on. */
export function isConversation(value: unknown): value is Conversation {
  if (!value || typeof value !== 'object') return false;
  const c = value as Partial<Conversation>;
  return typeof c.id === 'string' && typeof c.scene === 'string' && Array.isArray(c.turns) && typeof c.date === 'number';
}

/** Fills in fields older saved conversations (from the classic page) don't have. */
export function normalise(conversation: Conversation): Conversation {
  return {
    ...conversation,
    level: conversation.level === 'A2' ? 'A2' : 'A1',
    mode: conversation.mode === 'voice' ? 'voice' : 'type',
    tally: conversation.tally ?? {},
    ended: !!conversation.ended,
    review: conversation.review ?? null,
    costUsd: typeof conversation.costUsd === 'number' ? conversation.costUsd : 0,
  };
}

/** The style the partner spoke in last (the latest partner line that records one), or null. */
export function lastPartnerStyle(turns: Turn[]): string | null {
  for (let i = turns.length - 1; i >= 0; i--) {
    const turn = turns[i];
    if (turn?.role === 'them' && turn.style) return turn.style;
  }
  return null;
}

/** A turn as the server's Gesprek endpoints take it. Feedback only goes with a review (the marking doesn't use it). */
export function toChatTurns(turns: Turn[], { withFeedback = false }: { withFeedback?: boolean } = {}): Schemas['ChatTurn'][] {
  return turns.map((t) =>
    t.role === 'them'
      ? { role: 'them', nl: t.nl, ...(t.style ? { style: t.style } : {}) }
      : {
          role: 'you',
          text: t.text,
          voice: t.voice,
          ...(t.alts?.length ? { alts: t.alts.slice(0, 5) } : {}),
          ...(withFeedback && t.fb
            ? { feedback: { corrected: t.fb.corrected, issues: t.fb.issues.map(({ type, wrong, right }) => ({ type, wrong, right })) } }
            : {}),
        },
  );
}
