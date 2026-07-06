import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap } from '../../services/feedback';
import { colors, fonts, spacing } from '../../theme';

export type NavTab = 'CASES' | 'RANKS' | 'SETTINGS';

const NAV: { icon: React.ComponentProps<typeof FontAwesome5>['name']; label: NavTab; href: Href }[] = [
  { icon: 'folder-open', label: 'CASES', href: '/(game)' },
  { icon: 'trophy', label: 'RANKS', href: '/(game)/achievements' },
  { icon: 'cog', label: 'SETTINGS', href: '/(game)/settings' },
];

/**
 * Persistent bottom tab bar shared by the top-level screens (Cases / Ranks /
 * Settings). Switching uses `replace`, so these are true tabs — no back stack
 * and no back button. Detail screens (case, profile, coins) are pushed instead.
 */
export function BottomNav({ active }: { active: NavTab }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Tabs switch via `replace`, so hardware-back on Ranks/Settings would exit the
  // app. Instead, send it back to the Cases tab first (Cases → back exits, as
  // users expect from the home tab).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (active !== 'CASES') { router.replace('/(game)'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [active, router]);

  return (
    <View style={[styles.tabbar, { paddingBottom: insets.bottom || spacing.sm }]}>
      {NAV.map((t) => {
        const isActive = t.label === active;
        return (
          <Pressable
            key={t.label}
            hitSlop={4}
            style={styles.tab}
            onPress={() => { if (!isActive) { tap(); router.replace(t.href); } }}
          >
            <FontAwesome5 name={t.icon} size={18} color={isActive ? colors.accent : colors.textFaint} />
            <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabbar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', justifyContent: 'space-around',
    backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  tab: { alignItems: 'center', gap: 4, flex: 1 },
  tabLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textFaint, letterSpacing: 1 },
  tabLabelActive: { color: colors.accent },
});
