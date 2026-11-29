// Public API of the conversation feature: import from '@/features/conversation'.
export { useConversation, type ConversationSession } from './hooks/useConversation';
export { useConversationAudio } from './hooks/useConversationAudio';
export { ChatCard } from './ui/ChatCard';
export { ClaudeCard } from './ui/ClaudeCard';
export { HistoryCard } from './ui/HistoryCard';
export { LocalsCard } from './ui/LocalsCard';
export { profileFor } from './model/localSpeech';
export { MistakesCard } from './ui/MistakesCard';
export { SettingsCard } from './ui/SettingsCard';
export { problemOf } from './hooks/useConversation';
export { CLAUDE_MODELS, DEFAULT_MODEL, isClaudeModel, type ClaudeModel } from './model/claudeModels';
export type { ClaudeProblem } from './model/conversation';
export { diffWords, type DiffPart } from './model/wordDiff';
