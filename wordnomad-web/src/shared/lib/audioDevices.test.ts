import { afterEach, describe, expect, it, vi } from 'vitest';
import { audioPrefs, micConstraints, playOnChosenSpeaker } from './audioDevices';

describe('audioDevices', () => {
  afterEach(() => {
    audioPrefs.reset();
    vi.restoreAllMocks();
  });

  it('asks for the chosen microphone with the chosen clean-up', () => {
    expect(micConstraints()).toEqual({ noiseSuppression: true, echoCancellation: true, autoGainControl: true });
    audioPrefs.set({ micId: 'usb-mic', autoGainControl: false });
    expect(micConstraints()).toEqual({ deviceId: { exact: 'usb-mic' }, noiseSuppression: true, echoCancellation: true, autoGainControl: false });
  });

  it('plays through the chosen speakers where the browser allows it', async () => {
    const setSinkId = vi.fn(async () => {});
    Object.defineProperty(HTMLMediaElement.prototype, 'setSinkId', { value: setSinkId, configurable: true });
    const audio = document.createElement('audio');

    await playOnChosenSpeaker(audio);
    expect(setSinkId).not.toHaveBeenCalled();

    audioPrefs.set({ speakerId: 'headphones' });
    await playOnChosenSpeaker(audio);
    expect(setSinkId).toHaveBeenCalledWith('headphones');
    delete (HTMLMediaElement.prototype as { setSinkId?: unknown }).setSinkId;
  });
});
