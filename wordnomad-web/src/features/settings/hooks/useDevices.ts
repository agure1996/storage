import { useCallback, useEffect, useState } from 'react';
import { listDevices, openMic, type DeviceLists } from '@/shared/lib/audioDevices';

/**
 * The microphones and speakers on this computer, kept up to date when one is plugged in or out. Their names only
 * show once the microphone has been allowed; `allow` asks for that.
 */
export function useDevices() {
  const [devices, setDevices] = useState<DeviceLists>({ mics: [], speakers: [], named: false });
  const [blocked, setBlocked] = useState(false);

  const refresh = useCallback(() => {
    listDevices()
      .then(setDevices)
      .catch(() => setDevices({ mics: [], speakers: [], named: false }));
  }, []);

  useEffect(() => {
    refresh();
    const media = typeof navigator === 'undefined' ? undefined : (navigator.mediaDevices as MediaDevices | undefined);
    media?.addEventListener?.('devicechange', refresh);
    return () => media?.removeEventListener?.('devicechange', refresh);
  }, [refresh]);

  const allow = useCallback(async () => {
    try {
      const stream = await openMic();
      stream.getTracks().forEach((track) => track.stop());
      setBlocked(false);
    } catch {
      setBlocked(true);
    }
    refresh();
  }, [refresh]);

  return { ...devices, blocked, allow };
}
