import { afterEach, describe, expect, it, vi } from 'vitest';
import { audioPrefs } from './audioDevices';
import { installKeepAwake, routeToOutput, sleep, untilBuffered, wake, whenAwake } from './audioWake';

/** A stand-in for the browser's AudioContext: records what is started and connected. */
class FakeContext {
  static made: FakeContext[] = [];
  state = 'running';
  destination = {};
  keepAlive = { offset: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn(), disconnect: vi.fn() };
  element = { connect: vi.fn(), disconnect: vi.fn() };
  closed = false;
  setSinkId?: (id: string) => Promise<void> = vi.fn(async () => {});
  constructor() {
    FakeContext.made.push(this);
  }
  createConstantSource() {
    return this.keepAlive;
  }
  createMediaElementSource() {
    return this.element;
  }
  resume() {
    return Promise.resolve();
  }
  close() {
    this.closed = true;
    return Promise.resolve();
  }
}

describe('one output that is always open', () => {
  afterEach(() => {
    sleep();
    audioPrefs.reset();
    FakeContext.made = [];
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('opens one output on the first click, keeps it awake, and the first sound waits for it to wake', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    vi.useFakeTimers();
    const uninstall = installKeepAwake();

    window.dispatchEvent(new Event('pointerdown'));
    window.dispatchEvent(new Event('keydown'));
    expect(FakeContext.made).toHaveLength(1);
    const ctx = FakeContext.made[0]!;
    expect(ctx.keepAlive.offset.value).toBeGreaterThan(0);
    expect(ctx.keepAlive.offset.value).toBeLessThan(0.001);
    expect(ctx.keepAlive.start).toHaveBeenCalledTimes(1);

    let played = false;
    void whenAwake().then(() => (played = true));
    await vi.advanceTimersByTimeAsync(399);
    expect(played).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(played).toBe(true);
    uninstall();
  });

  it('plays recordings through the open output, and disconnects them after', () => {
    vi.stubGlobal('AudioContext', FakeContext);
    wake();
    const ctx = FakeContext.made[0]!;

    const unroute = routeToOutput(document.createElement('audio'));
    expect(ctx.element.connect).toHaveBeenCalledWith(ctx.destination);
    unroute!();
    expect(ctx.element.disconnect).toHaveBeenCalled();
  });

  it('leaves the element to play itself before the first click, or when only it can reach the chosen speaker', () => {
    vi.stubGlobal('AudioContext', FakeContext);
    expect(routeToOutput(document.createElement('audio'))).toBeNull();

    wake();
    FakeContext.made[0]!.setSinkId = undefined;
    audioPrefs.set({ speakerId: 'headphones' });
    expect(routeToOutput(document.createElement('audio'))).toBeNull();
  });

  it('follows Settings: keep-awake off stops only the signal, the output stays open for recordings', () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const uninstall = installKeepAwake();
    wake();
    const ctx = FakeContext.made[0]!;

    audioPrefs.set({ speakerId: 'headphones' });
    expect(ctx.setSinkId).toHaveBeenLastCalledWith('headphones');
    audioPrefs.set({ keepAwake: false });
    expect(ctx.keepAlive.stop).toHaveBeenCalled();
    expect(ctx.closed).toBe(false);
    expect(routeToOutput(document.createElement('audio'))).not.toBeNull();
    uninstall();
  });

  it('does nothing where there is no Web Audio, and never delays sound then', async () => {
    vi.stubGlobal('AudioContext', undefined);
    wake();
    await expect(whenAwake()).resolves.toBeUndefined();
    expect(routeToOutput(document.createElement('audio'))).toBeNull();
  });
});

describe('waiting for a recording to load', () => {
  afterEach(() => vi.useRealTimers());

  it('resolves once the whole recording can play', async () => {
    const audio = document.createElement('audio');
    let done = false;
    void untilBuffered(audio).then(() => (done = true));
    await Promise.resolve();
    expect(done).toBe(false);
    audio.dispatchEvent(new Event('canplaythrough'));
    await Promise.resolve();
    expect(done).toBe(true);
  });

  it('gives up waiting after the timeout, so a slow file still plays', async () => {
    vi.useFakeTimers();
    let done = false;
    void untilBuffered(document.createElement('audio'), 4000).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(3999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toBe(true);
  });
});
