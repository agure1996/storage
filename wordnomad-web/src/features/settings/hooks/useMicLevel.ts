import { useCallback, useEffect, useState } from 'react';
import { openMic, type AudioPrefs } from '@/shared/lib/audioDevices';

/**
 * A live loudness meter for the chosen microphone, with its clean-up switched on or off as chosen: start it, speak,
 * and `level` (0 to 1) moves. Restarts by itself when the settings change, and stops when the page closes.
 */
export function useMicLevel(prefs: AudioPrefs) {
  const [on, setOn] = useState(false);
  const [level, setLevel] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!on) return;
    let cancelled = false;
    let frame = 0;
    let stream: MediaStream | null = null;
    let context: AudioContext | null = null;
    openMic(prefs)
      .then((opened) => {
        if (cancelled) return opened.getTracks().forEach((t) => t.stop());
        stream = opened;
        context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        context.createMediaStreamSource(opened).connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        const tick = () => {
          analyser.getFloatTimeDomainData(samples);
          let sum = 0;
          for (const s of samples) sum += s * s;
          // loudness on a gentle curve, so normal speech fills about half the bar
          setLevel(Math.min(1, Math.sqrt(sum / samples.length) * 6));
          frame = requestAnimationFrame(tick);
        };
        tick();
        setFailed(false);
      })
      .catch(() => {
        setFailed(true);
        setOn(false);
      });
    const stop = () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      void context?.close();
      setLevel(0);
    };
    return stop;
  }, [on, prefs]);

  const toggle = useCallback(() => setOn((v) => !v), []);
  return { on, level, failed, toggle };
}
