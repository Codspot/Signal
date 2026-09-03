import type { FontAwesome5 } from '@expo/vector-icons';
import type { PhoneApps } from '../../data/caseSchema';

export type PhoneAppKey = keyof PhoneApps;
type FAName = React.ComponentProps<typeof FontAwesome5>['name'];

export interface PhoneAppDef {
  key: PhoneAppKey;
  label: string;
  icon: FAName;
  color: string;
  iconColor?: string;
  dock?: boolean;
}

/** iOS-style home grid apps with realistic icon colors. */
export const PHONE_APPS: PhoneAppDef[] = [
  { key: 'messages', label: 'Messages', icon: 'comment', color: '#34C759', dock: true },
  { key: 'photos', label: 'Photos', icon: 'images', color: '#FF375F' },
  { key: 'maps', label: 'Maps', icon: 'map-marked-alt', color: '#30B0C7' },
  { key: 'notes', label: 'Notes', icon: 'sticky-note', color: '#FECC00', iconColor: '#4a3b00' },
  { key: 'callLog', label: 'Phone', icon: 'phone-alt', color: '#34C759', dock: true },
  { key: 'browserHistory', label: 'Safari', icon: 'compass', color: '#0A84FF', dock: true },
  // The disguise. Label is overridden per case by vault.disguisedAs.
  { key: 'vault', label: 'Calculator', icon: 'calculator', color: '#1c1c1e' },
];

export function appItemCount(apps: PhoneApps, key: PhoneAppKey): number {
  const v = apps[key];
  return Array.isArray(v) ? v.length : 0;
}
