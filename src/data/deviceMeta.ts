import type { DeviceKey, Devices } from './caseSchema';

/** Display metadata for each device type, used by the hub and case cards. */
export const DEVICE_META: Record<DeviceKey, { icon: string; label: string }> = {
  phone: { icon: '📱', label: 'Phone' },
  bank: { icon: '🏦', label: 'Bank' },
  cctv: { icon: '📹', label: 'CCTV' },
  locker: { icon: '🔐', label: 'Locker' },
};

/** Ordered device keys present in a case's devices object. */
export function deviceKeysOf(devices: Devices): DeviceKey[] {
  return Object.keys(devices).filter((k) => k in DEVICE_META) as DeviceKey[];
}
