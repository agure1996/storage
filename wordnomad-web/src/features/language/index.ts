// Public API of the language feature: import from '@/features/language', never from its folders.
export { useTarget, type Flavour, type Target } from './hooks/useTarget';
export { FlavourTitle } from './ui/FlavourTitle';
export { useScriptPrefs } from './hooks/useScriptPrefs';
export { useMainForm, type MainFormApi, type SpeakArgs } from './hooks/useMainForm';
export type { BothForms } from './model/mainForm';
export { ScriptSettings } from './ui/ScriptSettings';
export { TargetText } from './ui/TargetText';
export { useArabicKeyboard, type ArabicKeyboard as ArabicKeyboardState } from './hooks/useArabicKeyboard';
export { ArabicKeyboard } from './ui/ArabicKeyboard';
export { arabicFor } from './model/arabicLayout';
export { useGridText } from './hooks/useGridText';
export { LanguageProvider, useLanguage, usePairPath } from './ui/LanguageProvider';
