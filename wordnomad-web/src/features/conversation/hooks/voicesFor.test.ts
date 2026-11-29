import { describe, expect, it } from 'vitest';
import type { Schemas } from '@/shared/api/client';
import type { Scene } from '../model/conversation';
import { voicesFor } from './useConversation';

const scene = { partnerVoice: 'MALE' } as Scene;
const style = (dialect: string | null) => ({ id: 's', label: 's', note: 'n', rule: 'r', naturalVersion: '', asksEveryTurn: true, dialect }) as Schemas['TalkStyle'];

/** Who speaks in which voice: the scene picks the partner's sex, the style picks the dialect. */
describe('voicesFor', () => {
  it('uses the standard voices, the partner as the scene says and you as the other', () => {
    expect(voicesFor(scene)).toEqual({ partner: 'male', you: 'female' });
    expect(voicesFor(scene, style(null))).toEqual({ partner: 'male', you: 'female' });
  });

  it('a dialect style speaks in that dialect, both of you', () => {
    expect(voicesFor(scene, style('ar-EG'))).toEqual({ partner: 'dialectMale', you: 'dialect', lang: 'ar-EG' });
    expect(voicesFor({ partnerVoice: 'FEMALE' } as Scene, style('ar-AE'))).toEqual({ partner: 'dialect', you: 'dialectMale', lang: 'ar-AE' });
  });
});
