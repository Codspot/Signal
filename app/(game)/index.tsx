import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/services/auth';
import { BottomNav } from '../../src/components/ui/BottomNav';
import { CaseCard } from '../../src/components/ui/CaseCard';
import { DailyCaseCard } from '../../src/components/ui/DailyCaseCard';
import { DailyRewardModal } from '../../src/components/ui/DailyRewardModal';
import { caseNumberOf, libraryCases, pickDailyCase } from '../../src/data/cases';
import { useCaseStore } from '../../src/stores/caseStore';
import { useCasesStore } from '../../src/stores/casesStore';
import { rankProgress, usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, spacing } from '../../src/theme';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const cases = useCasesStore((s) => s.cases);
  const loading = useCasesStore((s) => s.loading);
  const attempted = useCasesStore((s) => s.attempted);
  const source = useCasesStore((s) => s.source);
  const loadFromBackend = useCasesStore((s) => s.loadFromBackend);
  useEffect(() => { loadFromBackend(); }, [loadFromBackend]);

  const daily = pickDailyCase(cases);
  const library = libraryCases(cases);

  const { detectiveName, rank } = usePlayerStore();
  const { profile, session, configured } = useAuth();
  // Daily check-in belongs to a "playing" session — never over the sign-in
  // screen. Show it when signed in, or in pure-offline builds (no cloud).
  const canDaily = !!session || !configured;
  const avatarUrl = profile?.avatar_url ?? null;
  // Prefer the account's chosen name; fall back to username, then email handle,
  // then the local name — never the generic "DETECTIVE DETECTIVE" placeholder.
  const customName =
    (profile?.detective_name && profile.detective_name.toUpperCase() !== 'DETECTIVE' ? profile.detective_name : null) ??
    profile?.username ??
    profile?.email?.split('@')[0] ??
    (detectiveName && detectiveName.toLowerCase() !== 'detective' ? detectiveName : null);
  const displayName = (customName ?? 'Detective').toUpperCase();
  const coins = usePlayerStore((s) => s.coins);
  const totalScore = usePlayerStore((s) => s.totalScore);
  const rp = rankProgress(totalScore);
  const getStatus = useCaseStore((s) => s.getStatus);
  const openCase = (id: string) => router.push(`/(game)/case/${id}`);

  return (
    <View style={styles.screen}>
      {/* Fixed header (stays put while the list scrolls) */}
      <View style={[styles.headerBar, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable onPress={() => router.push('/(game)/profile')} hitSlop={6} style={styles.avatar} accessibilityRole="button" accessibilityLabel="Open profile">
              {avatarUrl
                ? <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
                : <FontAwesome5 name="user-secret" size={24} color={colors.textMuted} />}
            </Pressable>
            <View style={styles.headerNames}>
              <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.rank}>{rank().toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.headerIcons}>
            <Pressable hitSlop={8} onPress={() => router.push('/(game)/coins')} style={styles.coinChip} accessibilityRole="button" accessibilityLabel={`${coins} coins. Earn more`}>
              <Text style={styles.coinChipText}>{coins}</Text>
              <Text style={styles.coinChipIcon}>🪙</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: spacing.lg, paddingBottom: insets.bottom + 92 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Rank XP bar */}
        <Pressable onPress={() => router.replace('/(game)/achievements')} style={styles.xpCard}>
          <View style={styles.xpTop}>
            <Text style={styles.xpRank}>{rp.current.toUpperCase()}</Text>
            <Text style={styles.xpNext}>{rp.next ? `${rp.toNext.toLocaleString()} TO ${rp.next.toUpperCase()}` : 'MAX RANK'}</Text>
          </View>
          <View style={styles.xpTrack}><View style={[styles.xpFill, { width: `${rp.pct * 100}%` }]} /></View>
        </Pressable>

        {/* Hero daily case */}
        {daily && <DailyCaseCard detectiveCase={daily} caseNumber={caseNumberOf(daily)} onPress={() => openCase(daily.id)} />}

        {/* Case archives */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>CASE ARCHIVES</Text>
          {loading ? (
            <View style={styles.syncChip}><ActivityIndicator size="small" color={colors.textMuted} /><Text style={styles.syncText}>SYNCING</Text></View>
          ) : attempted && source === 'bundled' ? (
            <View style={styles.offlineChip}><FontAwesome5 name="wifi" size={9} color={colors.textMuted} /><Text style={styles.syncText}>OFFLINE</Text></View>
          ) : library.length > 0 ? (
            <Text style={styles.viewAll}>VIEW ALL →</Text>
          ) : null}
        </View>
        {cases.length === 0 ? (
          <View style={styles.emptyCases}>
            <FontAwesome5 name="folder-open" size={34} color={colors.textFaint} />
            <Text style={styles.emptyTitle}>NO CASES YET</Text>
            <Text style={styles.emptyBody}>New investigations are being prepared. Check back soon, Detective.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {library.map((c) => (
              <CaseCard
                key={c.id}
                detectiveCase={c}
                status={getStatus(c.id)}
                caseNumber={caseNumberOf(c)}
                onPress={() => openCase(c.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Daily check-in reward */}
      {canDaily && <DailyRewardModal />}

      <BottomNav active="CASES" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.xl },

  headerBar: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, backgroundColor: colors.bg, borderBottomWidth: 1, borderBottomColor: colors.border },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  headerNames: { flexShrink: 1 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  name: { fontFamily: fonts.display, fontSize: 19, color: colors.text, letterSpacing: 1 },
  rank: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 2, marginTop: 2 },
  headerIcons: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  coinChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: 'rgba(255,213,107,0.4)', borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 5 },
  coinChipText: { fontFamily: fonts.monoBold, fontSize: 14, color: '#FFD56B' },
  coinChipIcon: { fontSize: 13 },

  xpCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, gap: spacing.sm },
  xpTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  xpRank: { fontFamily: fonts.display, fontSize: 14, color: colors.accent, letterSpacing: 1.5 },
  xpNext: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 1 },
  xpTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  xpFill: { height: '100%', borderRadius: 3, backgroundColor: colors.accent },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  sectionTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 2 },
  viewAll: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 1 },
  syncChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  offlineChip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  syncText: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.textMuted, letterSpacing: 1 },
  list: { gap: spacing.md },
  emptyCases: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  emptyTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.textMuted, letterSpacing: 2, marginTop: spacing.sm },
  emptyBody: { fontFamily: fonts.mono, fontSize: 13, color: colors.textFaint, textAlign: 'center', lineHeight: 19 },
});
