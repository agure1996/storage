/** The models the server allows (wordnomad.claude.models in application.yml), cheapest first. */
export const CLAUDE_MODELS = [
  { id: 'claude-haiku-4-5-20251001', labelKey: 'haiku' },
  { id: 'claude-sonnet-5-5', labelKey: 'sonnet' },
] as const;

export type ClaudeModel = (typeof CLAUDE_MODELS)[number]['id'];
export const DEFAULT_MODEL: ClaudeModel = CLAUDE_MODELS[0].id;

export function isClaudeModel(value: string | null): value is ClaudeModel {
  return CLAUDE_MODELS.some((m) => m.id === value);
}
