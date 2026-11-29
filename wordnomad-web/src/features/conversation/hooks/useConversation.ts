import { useCallback, useRef, useState } from 'react';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { ApiError } from '@/shared/api/errors';
import { readLocal, readPairLocal, writeLocal, writePairLocal, type PairLike } from '@/shared/lib/storage';
import { useMarkMessage, useReviewConversation } from '../api/claude';
import { useSaveConversation, useSavedConversation } from '../api/conversations';
import { CutOffReplyError, GarbledReplyError, parseJsonReply, readMarking, readReply, retryIfGarbled, toReview } from '../model/claudeReply';
import { DEFAULT_MODEL, isClaudeModel, type ClaudeModel } from '../model/claudeModels';
import {
  isConversation,
  MIN_TO_REVIEW,
  normalise,
  startConversation,
  toChatTurns,
  withError,
  withMarking,
  withMessage,
  withPartnerTurn,
  yourMessages,
  type AnswerMode,
  type ClaudeProblem,
  type Conversation,
  type Scene,
  type SpeakingLevel,
} from '../model/conversation';
import { profileFor, scenesFor } from '../model/localSpeech';
import type { ConversationAudio, Voices } from './useConversationAudio';

const CURRENT_KEY = 'wordnomad.conversation.current';
const STYLE_KEY = 'wordnomad.conversation.style';
const MODEL_KEY = 'wordnomad.conversation.model';

/** The reasons the server gives for a failed Claude call (ProblemDetail.reason), each with its own message. */
const SERVER_REASONS: ReadonlySet<string> = new Set<ClaudeProblem>([
  'keyRefused',
  'noCredit',
  'rejected',
  'rateLimited',
  'overloaded',
  'unreachable',
  'budgetUsed',
  // sentence checks (Uitspraak): the server reads Claude's answer itself, and limits how often it is asked
  'tooFast',
  'garbled',
  'cutOff',
]);

/** What went wrong with a call to Claude, as a code the page turns into words. */
export function problemOf(error: unknown): ClaudeProblem {
  if (error instanceof CutOffReplyError) return 'cutOff';
  if (error instanceof GarbledReplyError) return 'garbled';
  if (error instanceof ApiError) {
    const reason = error.problem.reason;
    if (reason && SERVER_REASONS.has(reason)) return reason as ClaudeProblem;
    if (error.status === 503) return 'notConfigured';
    if (error.status === 429) return 'rateLimited';
    if (error.status === 0 || error.status >= 500) return 'upstream';
    return 'refused';
  }
  if (error instanceof TypeError) return 'offline';
  return 'upstream';
}

/** Anthropic's own words go to the browser console (F12): the page shows the short version. */
function logProblem(error: unknown) {
  if (error instanceof ApiError && error.problem.upstreamMessage) console.warn('Claude said:', error.problem.upstreamMessage);
}

export function voicesFor(scene: Scene, style?: Schemas['TalkStyle']): Voices {
  const partnerIsMale = scene.partnerVoice === 'MALE';
  if (style?.dialect) {
    return partnerIsMale ? { partner: 'dialectMale', you: 'dialect', lang: style.dialect } : { partner: 'dialect', you: 'dialectMale', lang: style.dialect };
  }
  return partnerIsMale ? { partner: 'male', you: 'female' } : { partner: 'female', you: 'male' };
}

/** The style to start with: the one saved for this pair, else one in the learner's chosen dialect, else the first. */
function initialStyle(styles: Schemas['TalkStyle'][], saved: string | null, dialect: string | null): string {
  if (styles.some((s) => s.id === saved)) return saved as string;
  return (styles.find((s) => dialect && s.dialect === dialect) ?? styles[0])?.id ?? '';
}

/** The conversation you had open, if it still fits the scenes on offer. */
/** The open conversation and the speaking style are kept per language pair, so switching language never mixes them. */
function readCurrent(scenes: Scene[], pair: PairLike): Conversation | null {
  try {
    const parsed: unknown = JSON.parse(readPairLocal(CURRENT_KEY, pair) ?? 'null');
    return isConversation(parsed) && scenes.some((s) => s.id === parsed.scene) ? normalise(parsed) : null;
  } catch {
    return null;
  }
}

/**
 * Conversation practice: you write or speak a message, Claude marks it and answers as the partner, and after
 * 8 messages (or when the goal is reached, or when you end it) Claude reviews the whole conversation.
 * The open conversation is kept in this browser so a reload doesn't lose it; every marked message and the review
 * are also saved to the server, where the history comes from.
 */
/** @param dialect the locale of the learner's main form when it is a dialect (Egyptian: ar-EG), to pick a first style */
export function useConversation(guide: Schemas['ConversationGuide'], audio: ConversationAudio, dialect: string | null = null) {
  const { pair } = useLanguage();
  const sceneById = useCallback((id: string) => guide.scenes.find((s) => s.id === id) ?? (guide.scenes[0] as Scene), [guide]);
  const [styleId, setStyleId] = useState(() => initialStyle(guide.styles, readPairLocal(STYLE_KEY, pair), dialect));
  const [current, setCurrent] = useState<Conversation>(() => {
    // a first conversation starts in a scene of the style's dialect (Cairo for Egyptian)
    const firstStyle = guide.styles.find((s) => s.id === styleId) ?? (guide.styles[0] as Schemas['TalkStyle']);
    return readCurrent(guide.scenes, pair) ?? startConversation((scenesFor(guide.scenes, firstStyle)[0] ?? guide.scenes[0]) as Scene, 'A1', 'type', Date.now(), firstStyle.id);
  });
  // The latest conversation, for async steps that finish after a re-render.
  const latest = useRef(current);
  const [busy, setBusy] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewProblem, setReviewProblem] = useState<ClaudeProblem | null>(null);
  const [model, setModelState] = useState<ClaudeModel>(() => {
    const saved = readLocal(MODEL_KEY);
    return isClaudeModel(saved) ? saved : DEFAULT_MODEL;
  });
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [viewingEdits, setViewingEdits] = useState<Conversation | null>(null);
  const saved = useSavedConversation(viewingId);
  const markMessage = useMarkMessage();
  const reviewConversation = useReviewConversation();
  const save = useSaveConversation();

  const style = guide.styles.find((s) => s.id === styleId) ?? (guide.styles[0] as Schemas['TalkStyle']);
  const viewing = viewingId ? (viewingEdits?.id === viewingId ? viewingEdits : (saved.data ?? null)) : null;
  const shown = viewing ?? current;
  const scene = sceneById(shown.scene);

  const commit = useCallback((next: Conversation) => {
    latest.current = next;
    setCurrent(next);
    writePairLocal(CURRENT_KEY, pair, JSON.stringify(next));
  }, [pair]);

  const finish = useCallback(async () => {
    const ended = { ...latest.current, ended: true };
    commit(ended);
    setReviewing(true);
    setReviewProblem(null);
    try {
      const { reply, review } = await retryIfGarbled(async () => {
        const reply = await reviewConversation.mutateAsync({ scene: ended.scene, model, turns: toChatTurns(ended.turns, { withFeedback: true }) });
        return { reply, review: readReply(reply, (text) => toReview(parseJsonReply(text))) };
      });
      const reviewed = { ...latest.current, review, costUsd: latest.current.costUsd + reply.costUsd };
      commit(reviewed);
      save.mutate(reviewed);
    } catch (error) {
      // the page says what went wrong and offers "Try the review again"
      logProblem(error);
      setReviewProblem(problemOf(error));
    } finally {
      setReviewing(false);
    }
  }, [commit, reviewConversation, model, save]);

  const mark = useCallback(
    async (index: number) => {
      const conversation = latest.current;
      const sceneNow = sceneById(conversation.scene);
      const last = conversation.turns[index];
      if (!last || last.role !== 'you') return;
      setBusy(true);
      try {
        // the server builds the prompt from these: the scene, the style, the level and the turns so far
        const body = { scene: conversation.scene, style: style.id, level: conversation.level, model, turns: toChatTurns(conversation.turns.slice(0, index + 1)) };
        const { reply, marking } = await retryIfGarbled(async () => {
          const reply = await markMessage.mutateAsync(body);
          return { reply, marking: readReply(reply, readMarking) };
        });
        const next = withMarking(latest.current, index, marking.feedback, marking.reply, marking.ended, reply.costUsd, style.id);
        commit(next);
        setBusy(false);
        save.mutate(next);
        const voices = voicesFor(sceneNow, style);
        audio.play({ key: String(next.turns.length - 1), text: marking.reply.nl, voice: voices.partner, lang: voices.lang });
        if (next.ended) void finish();
      } catch (error) {
        logProblem(error);
        commit(withError(latest.current, index, problemOf(error)));
        setBusy(false);
      }
    },
    [audio, commit, markMessage, finish, model, save, sceneById, style],
  );

  const start = useCallback(
    (sceneId: string) => {
      audio.stop();
      setViewingId(null);
      const fresh = startConversation(sceneById(sceneId), latest.current.level, latest.current.mode, Date.now(), style.id);
      commit(fresh);
      const voices = voicesFor(sceneById(sceneId), style);
      if (fresh.mode === 'voice') audio.play({ key: '0', text: fresh.turns[0]?.role === 'them' ? fresh.turns[0].nl : '', voice: voices.partner, lang: voices.lang });
    },
    [audio, commit, sceneById, style],
  );

  /** Changes one partner turn of the conversation on screen (yours, or one from the history). */
  const changePartnerTurn = (index: number, change: { showEn?: boolean; shown?: boolean }) => {
    if (viewing) setViewingEdits(withPartnerTurn(viewing, index, change));
    else commit(withPartnerTurn(latest.current, index, change));
  };

  const canSend = !busy && !reviewing && !current.ended && !viewing;

  return {
    guide,
    current,
    /** The conversation on screen: a past one from the history, or the current one. */
    shown,
    viewing,
    loadingPast: viewingId !== null && saved.isPending,
    pastFailed: viewingId !== null && saved.isError,
    scene,
    voices: voicesFor(scene, style),
    busy,
    reviewing,
    /** Why the last review failed, if it did. */
    reviewProblem,
    canSend,
    canEnd: canSend && yourMessages(current) >= MIN_TO_REVIEW,
    style,
    /** The scenes on offer with this style: Cairo for Egyptian, the Gulf for Khaleeji (see scenesFor). */
    scenes: scenesFor(guide.scenes, style),
    /** How locals talk in this style's dialect, if it has one. */
    profile: profileFor(guide.profiles, style.dialect),
    setStyle: (id: string) => {
      writePairLocal(STYLE_KEY, pair, id);
      setStyleId(id);
      // A conversation not yet started moves to a scene of the new style's dialect (Cairo for Egyptian).
      const next = guide.styles.find((s) => s.id === id);
      const offered = next ? scenesFor(guide.scenes, next) : guide.scenes;
      const now = latest.current;
      if (!viewing && yourMessages(now) === 0 && !offered.some((s) => s.id === now.scene) && offered[0]) {
        commit(startConversation(offered[0], now.level, now.mode, Date.now(), id));
      }
    },
    model,
    setModel: (value: ClaudeModel) => {
      writeLocal(MODEL_KEY, value);
      setModelState(value);
    },
    setLevel: (level: SpeakingLevel) => commit({ ...latest.current, level }),
    setMode: (mode: AnswerMode) => commit({ ...latest.current, mode }),
    start,
    send: (text: string, alts: string[] | null = null) => {
      const clean = text.trim();
      if (!clean || !canSend) return;
      audio.stop();
      const next = withMessage(latest.current, clean, latest.current.mode === 'voice', alts);
      commit(next);
      void mark(next.turns.length - 1);
    },
    retry: (index: number) => void mark(index),
    end: () => {
      if (canSend && yourMessages(latest.current) >= MIN_TO_REVIEW) void finish();
    },
    retryReview: () => void finish(),
    toggleEnglish: (index: number) => {
      const turn = shown.turns[index];
      if (turn?.role === 'them') changePartnerTurn(index, { showEn: !turn.showEn });
    },
    reveal: (index: number) => changePartnerTurn(index, { shown: true }),
    view: (id: string | null) => {
      audio.stop();
      setViewingEdits(null);
      setViewingId((open) => (open === id ? null : id));
    },
  };
}

export type ConversationSession = ReturnType<typeof useConversation>;
