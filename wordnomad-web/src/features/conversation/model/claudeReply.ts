import { jsonrepair } from 'jsonrepair';
import type { Feedback, Review } from './conversation';

/** Thrown when Claude's answer isn't the JSON the prompt asked for. */
export class GarbledReplyError extends Error {
  constructor() {
    super('The answer came back garbled.');
  }
}

/**
 * Thrown when Claude's answer was cut off at the token limit and couldn't be read. Not retried: asking again gets
 * the same long answer cut off in the same place, and is billed again.
 */
export class CutOffReplyError extends Error {
  constructor() {
    super('The answer was cut off.');
  }
}

/**
 * Reads a reply with `read`; when it can't be read and Claude stopped at the token limit, says so (CutOffReplyError)
 * instead of "garbled", so it isn't retried. A cut-off answer that still parses (jsonrepair closes the braces) is used.
 */
export function readReply<T>(reply: { text: string; stopReason?: string }, read: (text: string) => T): T {
  try {
    return read(reply.text);
  } catch (error) {
    if (error instanceof GarbledReplyError && reply.stopReason === 'max_tokens') throw new CutOffReplyError();
    throw error;
  }
}

/**
 * Claude is asked for JSON only, but may wrap it in words: take from the first "{" to the last "}". Near-misses are
 * repaired rather than thrown away: the cheaper model sometimes leaves a quote mark unescaped inside Arabic text
 * ("قل "أبي" بوضوح"), or stops just short of the closing braces.
 */
export function parseJsonReply(text: string): unknown {
  const start = text.indexOf('{');
  if (start < 0) throw new GarbledReplyError();
  const end = text.lastIndexOf('}');
  const json = end > start ? text.slice(start, end + 1) : text.slice(start);
  try {
    return JSON.parse(json);
  } catch {
    try {
      return JSON.parse(jsonrepair(text.slice(start)));
    } catch {
      throw new GarbledReplyError();
    }
  }
}

/** Runs a Claude call once more when its answer comes back garbled: a second try almost always comes back clean. */
export async function retryIfGarbled<T>(attempt: () => Promise<T>): Promise<T> {
  try {
    return await attempt();
  } catch (error) {
    if (error instanceof GarbledReplyError) return attempt();
    throw error;
  }
}

/** Parses and checks a marking; on failure the raw answer goes to the browser console (F12), to see what came back. */
export function readMarking(text: string): Marking {
  try {
    return toMarking(parseJsonReply(text));
  } catch (error) {
    console.warn('Claude marking could not be read. Raw answer:', text);
    throw error;
  }
}

const str = (value: unknown) => (value == null ? '' : String(value));
const record = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {});

export interface Marking {
  feedback: Feedback;
  reply: { nl: string; en: string };
  ended: boolean;
}

/**
 * The partner's line from the reply object. The prompt's template calls it "nl", but a model sometimes renames the
 * key after the language it is speaking ("ar", "arabic", "text"); any text that isn't the English one will do.
 */
function partnerLine(reply: Record<string, unknown>): string {
  if (typeof reply.nl === 'string' && reply.nl) return reply.nl;
  const other = Object.entries(reply).find(([key, value]) => key !== 'en' && typeof value === 'string' && value.trim());
  return other ? String(other[1]) : '';
}

/** The marking of one message and the partner's reply, cleaned up: score 0-5, at most 5 issues, types lower-case. */
export function toMarking(raw: unknown): Marking {
  const r = record(raw);
  const f = record(r.feedback);
  const reply = record(r.reply);
  const line = partnerLine(reply);
  if (!r.feedback || !line) throw new GarbledReplyError();
  const issues = Array.isArray(f.issues) ? f.issues.slice(0, 5).map(record) : [];
  return {
    feedback: {
      score: Math.max(0, Math.min(5, Math.round(Number(f.score) || 0))),
      verdict: str(f.verdict),
      corrected: str(f.corrected),
      natural: str(f.natural),
      issues: issues.map((x) => ({ type: str(x.type || 'other').toLowerCase(), wrong: str(x.wrong), right: str(x.right), why: str(x.why) })),
      good: str(f.good),
    },
    reply: { nl: line, en: str(reply.en) },
    ended: r.ended === true,
  };
}

export function toReview(raw: unknown): Review {
  const r = record(raw);
  if (!raw || typeof raw !== 'object') throw new GarbledReplyError();
  return {
    headline: str(r.headline),
    summary: str(r.summary),
    goalMet: r.goalMet === true,
    level: str(r.level),
    strengths: Array.isArray(r.strengths) ? r.strengths.map(str) : [],
    patterns: Array.isArray(r.patterns)
      ? r.patterns.map(record).map((p) => ({ title: str(p.title), rule: str(p.rule), drills: Array.isArray(p.drills) ? p.drills.map(str) : [] }))
      : [],
  };
}
