import { afterEach, describe, expect, it, vi } from 'vitest';
import { takeWarmTrack, warmMic } from './audioDevices';

function fakeTrack(label = 'Microphone (USB PnP Audio Device)') {
  const track = { label, readyState: 'live', stop: vi.fn(), clone: vi.fn() };
  track.clone.mockImplementation(() => ({ ...track, stop: vi.fn() }));
  return track;
}

function fakeBrowser(permission: PermissionState, track = fakeTrack()) {
  const stream = { active: true, getAudioTracks: () => [track], getTracks: () => [track] };
  const getUserMedia = vi.fn(() => Promise.resolve(stream));
  vi.stubGlobal('navigator', { ...navigator, permissions: { query: () => Promise.resolve({ state: permission }) }, mediaDevices: { getUserMedia } });
  return { getUserMedia, track };
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('a warm microphone', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens the microphone in advance and hands out a copy of its ready track, closing it when the screen goes', async () => {
    const { getUserMedia, track } = fakeBrowser('granted');
    const release = warmMic();
    await settle();
    await settle();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(takeWarmTrack()).not.toBeNull();
    expect(track.clone).toHaveBeenCalled();
    release();
    expect(track.stop).toHaveBeenCalled();
    expect(takeWarmTrack()).toBeNull();
  });

  it('never opens it without permission already given (no prompt just for opening a page)', async () => {
    const { getUserMedia } = fakeBrowser('prompt');
    const release = warmMic();
    await settle();
    await settle();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(takeWarmTrack()).toBeNull();
    release();
  });

  it("doesn't keep a Bluetooth headset's call mode open", async () => {
    const { track } = fakeBrowser('granted', fakeTrack('Headset (WH-1000XM4 Hands-Free)'));
    const release = warmMic();
    await settle();
    await settle();
    expect(takeWarmTrack()).toBeNull();
    expect(track.stop).toHaveBeenCalled();
    release();
  });
});
