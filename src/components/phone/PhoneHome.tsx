import { FontAwesome5 } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import type { PhoneApps } from '../../data/caseSchema';
import { fonts, spacing } from '../../theme';
import { PHONE_APPS, type PhoneAppDef, type PhoneAppKey } from './phoneAppMeta';

interface Props {
  apps: PhoneApps;
  wallpaper: ImageSourcePropType | null;
  onOpenApp: (key: PhoneAppKey) => void;
}

// Decorative, non-functional apps that make the home feel like a real phone.
type Deco = { label: string; icon: React.ComponentProps<typeof FontAwesome5>['name']; color: string; iconColor?: string };
const DECO: Deco[] = [
  { label: 'Camera', icon: 'camera', color: '#3a3a3c' },
  { label: 'Calendar', icon: 'calendar-alt', color: '#fff', iconColor: '#FF3B30' },
  { label: 'Clock', icon: 'clock', color: '#1c1c1e' },
  { label: 'Weather', icon: 'cloud-sun', color: '#4a9be0' },
  { label: 'Settings', icon: 'cog', color: '#8e8e93' },
];

const APP = (k: PhoneAppKey) => PHONE_APPS.find((a) => a.key === k)!;

function Icon({ def, onPress }: { def: PhoneAppDef | Deco; onPress?: () => void }) {
  return (
    <Pressable style={styles.app} onPress={onPress} disabled={!onPress}>
      <View style={[styles.iconTile, { backgroundColor: def.color }]}>
        <FontAwesome5 name={def.icon as any} size={26} color={def.iconColor ?? '#fff'} solid />
      </View>
      <Text style={styles.label} numberOfLines={1}>{def.label}</Text>
    </Pressable>
  );
}

export function PhoneHome({ apps, wallpaper, onOpenApp }: Props) {
  // The vault wears its disguise here — the player must see the door from the
  // first second, long before they find the key.
  const vault = apps.vault
    ? { ...APP('vault'), label: apps.vault.disguisedAs ?? 'Calculator' }
    : null;

  const grid: { def: PhoneAppDef | Deco; key?: PhoneAppKey }[] = [
    { def: APP('photos'), key: 'photos' },
    { def: APP('maps'), key: 'maps' },
    { def: APP('notes'), key: 'notes' },
    ...(vault ? [{ def: vault, key: 'vault' as PhoneAppKey }] : []),
    ...DECO.filter((d) => !vault || d.label !== 'Camera').map((d) => ({ def: d })),
  ];
  const dock: { def: PhoneAppDef; key: PhoneAppKey }[] = [
    { def: APP('callLog'), key: 'callLog' },
    { def: APP('messages'), key: 'messages' },
    { def: APP('browserHistory'), key: 'browserHistory' },
  ];

  return (
    <View style={styles.container}>
      {wallpaper ? (
        <Image source={wallpaper} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]} />
      )}
      <View style={styles.scrim} />

      <View style={styles.grid}>
        {grid.map((g, i) => (
          <Icon key={i} def={g.def} onPress={g.key ? () => onOpenApp(g.key!) : undefined} />
        ))}
      </View>

      <View style={styles.dock}>
        {dock.map((d) => (
          <Icon key={d.key} def={d.def} onPress={() => onOpenApp(d.key)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: spacing.xl },
  fallback: { backgroundColor: '#10101a' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(8,8,14,0.35)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.sm, paddingTop: spacing.lg, rowGap: spacing.lg },
  app: { width: '25%', alignItems: 'center', gap: 5 },
  iconTile: { width: 58, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  label: { color: '#fff', fontSize: 11, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 3 },
  dock: { marginTop: 'auto', marginHorizontal: spacing.md, marginBottom: spacing.md, paddingVertical: spacing.md, borderRadius: 28, backgroundColor: 'rgba(80,80,95,0.35)', flexDirection: 'row', justifyContent: 'space-around' },
});
