import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CaseCard } from '../../src/components/ui/CaseCard';
import { DailyCaseCard } from '../../src/components/ui/DailyCaseCard';
import { useCaseStore } from '../../src/stores/caseStore';
import { useCasesStore } from '../../src/stores/casesStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, spacing } from '../../src/theme';

// App-level sections only. Evidence + Map are per-case (inside the Device Hub).
type Tab = { icon: React.ComponentProps<typeof FontAwesome5>['name']; label: string; active?: boolean };
const TABS: Tab[] = [
  { icon: 'folder-open', label: 'CASES', active: true },
  { icon: 'trophy', label: 'RANKS' },
  { icon: 'user-secret', label: 'PROFILE' },
  { icon: 'cog', label: 'SETTINGS' },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const cases = useCasesStore((s) => s.cases);
  const loadFromBackend = useCasesStore((s) => s.loadFromBackend);
  useEffect(() => { loadFromBackend(); }, [loadFromBackend]);

  const daily = cases.find((c) => c.dailyCase);
  const library = cases.filter((c) => !c.dailyCase);

  const { detectiveName, rank } = usePlayerStore();
  const getStatus = useCaseStore((s) => s.getStatus);
  const openCase = (id: string) => router.push(`/(game)/case/${id}`);

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + 92 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Compact header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatar}>
              <FontAwesome5 name="user-secret" size={24} color={colors.textMuted} />
            </View>
            <View>
              <Text style={styles.name}>DETECTIVE {detectiveName.toUpperCase()}</Text>
              <Text style={styles.rank}>{rank().toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.headerIcons}>
            <View>
              <FontAwesome5 name="bell" size={19} color={colors.textMuted} />
              <View style={styles.notifDot} />
            </View>
            <Pressable hitSlop={8} onPress={() => router.push('/(game)/ad-studio')}>
              <FontAwesome5 name="cog" size={19} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* Hero daily case */}
        {daily && <DailyCaseCard detectiveCase={daily} onPress={() => openCase(daily.id)} />}

        {/* Case archives */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>CASE ARCHIVES</Text>
          <Text style={styles.viewAll}>VIEW ALL →</Text>
        </View>
        <View style={styles.list}>
          {library.map((c, i) => (
            <CaseCard
              key={c.id}
              detectiveCase={c}
              status={getStatus(c.id)}
              caseNumber={392 - i * 81}
              onPress={() => openCase(c.id)}
            />
          ))}
        </View>
      </ScrollView>

      {/* Bottom tab bar */}
      <View style={[styles.tabbar, { paddingBottom: insets.bottom || spacing.sm }]}>
        {TABS.map((t) => (
          <Pressable
            key={t.label}
            hitSlop={4}
            style={styles.tab}
            onPress={t.label === 'SETTINGS' ? () => router.push('/(game)/ad-studio') : undefined}
          >
            <FontAwesome5 name={t.icon} size={18} color={t.active ? colors.accent : colors.textFaint} />
            <Text style={[styles.tabLabel, t.active && styles.tabLabelActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.xl },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: fonts.display, fontSize: 19, color: colors.text, letterSpacing: 1 },
  rank: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 2, marginTop: 2 },
  headerIcons: { flexDirection: 'row', gap: spacing.xl, alignItems: 'center' },
  notifDot: { position: 'absolute', top: -2, right: -2, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },

  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  sectionTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 2 },
  viewAll: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 1 },
  list: { gap: spacing.md, marginTop: -spacing.sm },

  tabbar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  tab: { alignItems: 'center', gap: 4, flex: 1 },
  tabLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textFaint, letterSpacing: 1 },
  tabLabelActive: { color: colors.accent },
});
