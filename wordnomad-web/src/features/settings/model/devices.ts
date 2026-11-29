/**
 * Reading the browser's device list. Chrome and Edge list the system default twice: once as itself and once as an
 * entry with the id "default", labelled "Default - <its name>". That entry is what anything without a chosen device
 * uses, including the speech checker in browsers that can't take the microphone chosen in Settings.
 */
export function defaultDeviceName(devices: MediaDeviceInfo[]): string | null {
  const entry = devices.find((d) => d.deviceId === 'default');
  return entry?.label ? entry.label.replace(/^Default\s*-\s*/i, '') : null;
}

/**
 * A Bluetooth headset's call mode ("Communications - …", "… Hands-Free"): low-quality sound, and while it is in use
 * Windows switches the whole headset to it, which can take its microphone away from everything else.
 */
export function isCallMode(label: string | null | undefined): boolean {
  return Boolean(label && /^communications\b|hands-?free/i.test(label));
}

/** The label of a device by id, or null. */
export function labelOf(devices: MediaDeviceInfo[], id: string | null): string | null {
  return devices.find((d) => d.deviceId === id)?.label || null;
}
