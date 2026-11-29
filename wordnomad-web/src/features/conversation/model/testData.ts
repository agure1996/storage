import type { Scene, TalkStyle } from './conversation';

/** Shared by this folder's tests. */
export const cafe: Scene = {
  id: 'cafe',
  label: 'Café',
  partner: 'Sanne',
  partnerVoice: 'FEMALE',
  place: 'Café De Kade, Delft',
  goal: 'Order a drink and something to eat, then ask for the bill.',
  role: 'Sanne, a friendly waiter at a café in Delft.',
  openingLine: 'Goedemiddag! Wat wilt u drinken?',
  openingTranslation: 'Good afternoon! What would you like to drink?',
};

export const textbook: TalkStyle = { id: 'clear', label: 'Textbook', note: 'Clear.', rule: 'Speak clear, standard, careful Dutch.', naturalVersion: '', asksEveryTurn: true };
export const local: TalkStyle = { id: 'local', label: 'Like a local', note: 'Casual.', rule: 'Speak like a relaxed local.', naturalVersion: ', the way a casual young local would say it', asksEveryTurn: false };
