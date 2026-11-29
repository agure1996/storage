import { describe, expect, it } from 'vitest';
import { pickVoice, spokenText } from './speech';

const voice = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;

describe('pickVoice', () => {
  it('prefers a natural voice for the exact locale', () => {
    const voices = [voice('Microsoft Frank', 'nl-NL'), voice('Microsoft Fenna Online (Natural)', 'nl-NL'), voice('Microsoft Sonia', 'en-GB')];

    expect(pickVoice(voices, 'nl-NL')?.name).toBe('Microsoft Fenna Online (Natural)');
  });

  it('never falls back to another language\'s voice', () => {
    expect(pickVoice([voice('Microsoft Sonia', 'en-GB'), voice('Flemish', 'nl-BE')], 'nl-NL')).toBeUndefined();
  });
});

describe('spokenText', () => {
  it('drops reader hints in brackets', () => {
    expect(spokenText('werken (werk / werkt)')).toBe('werken');
  });
});

describe('pickVoice with a voice asked for', () => {
  const voices = [voice('Microsoft Fenna Online (Natural)', 'nl-NL'), voice('Microsoft Maarten Online (Natural)', 'nl-NL'), voice('Microsoft Colette', 'nl-NL')];

  it('takes the matching Dutch voice', () => {
    expect(pickVoice(voices, 'nl-NL', 'male')?.name).toBe('Microsoft Maarten Online (Natural)');
    expect(pickVoice(voices, 'nl-NL', 'colette')?.name).toBe('Microsoft Colette');
  });

  it('falls back to the best Dutch voice when that one is missing', () => {
    expect(pickVoice([voice('Microsoft Fenna Online (Natural)', 'nl-NL')], 'nl-NL', 'male')?.name).toBe('Microsoft Fenna Online (Natural)');
  });
});

describe('pickVoice for Arabic', () => {
  it('takes the Gulf voice for Khaleeji, and any Arabic voice rather than none', () => {
    const voices = [voice('Microsoft Zariyah Online (Natural)', 'ar-SA'), voice('Microsoft Fatima Online (Natural)', 'ar-AE'), voice('Microsoft Sonia', 'en-GB')];
    expect(pickVoice(voices, 'ar-AE', 'dialect')?.name).toBe('Microsoft Fatima Online (Natural)');
    expect(pickVoice(voices, 'ar-SA', 'female')?.name).toBe('Microsoft Zariyah Online (Natural)');
    expect(pickVoice([voice('Google العربية', 'ar-XA')], 'ar-SA')?.name).toBe('Google العربية');
    expect(pickVoice([voice('Microsoft Sonia', 'en-GB')], 'ar-SA')).toBeUndefined();
  });
});
