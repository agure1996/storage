import { describe, expect, it } from 'vitest';
import { defaultDeviceName, isCallMode, labelOf } from './devices';

const device = (deviceId: string, label: string) => ({ deviceId, label, kind: 'audioinput', groupId: '' }) as MediaDeviceInfo;

describe('device list', () => {
  const mics = [device('default', 'Default - Headset (soundcore P31i Hands-Free)'), device('usb', 'Microphone (USB PnP Audio Device)')];

  it('names the device the browser uses by default', () => {
    expect(defaultDeviceName(mics)).toBe('Headset (soundcore P31i Hands-Free)');
    expect(defaultDeviceName([device('usb', 'Microphone (USB PnP Audio Device)')])).toBeNull();
    expect(labelOf(mics, 'usb')).toBe('Microphone (USB PnP Audio Device)');
  });

  it("spots a Bluetooth headset's call mode", () => {
    expect(isCallMode('Communications - Headphones (soundcore P31i) (Bluetooth)')).toBe(true);
    expect(isCallMode('Headset (soundcore P31i Hands-Free)')).toBe(true);
    expect(isCallMode('Headphones (soundcore P31i) (Bluetooth)')).toBe(false);
    expect(isCallMode(null)).toBe(false);
  });
});
