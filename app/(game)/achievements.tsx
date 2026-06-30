import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACHIEVEMENTS } from '../../src/data/achievements';
import { rankProgress, usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, radius, spacing } from '../../src/theme';

export default function AchievementsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const totalScore = usePlayerStore((s) => s.totalScore);
  const unlocked = usePlayerStore((s) => s.achievements);
  const rp = rankProgress(totalScore);
  const unlockedCount = ACHIEVEMENTS.filter((a) => unlocked.includes(a.id)).length;

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}><FontAwesome5 name="arrow-left" size={18} color={colors.text} /></Pressable>
        <Text style={styles.topTitle}>HONORS</Text>
        <View style={{ width: 18 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]} showsVerticalScrollIndicator={false}>
        {/* Rank progress */}
        <View style={styles.rankCard}>
          <View style={styles.rankRow}>
            <View>
              <Text style={styles.rankKicker}>CURRENT RANK</Text>
              <Text style={styles.rankName}>{rp.current.toUpperCase()}</Text>
            </View>
            <FontAwesome5 name="shield-alt" size={30} color={colors.accent} />
          </View>
          <View style={styles.track}><View style={[styles.fill, { width: `${rp.pct * 100}%` }]} /></View>
          <Text style={styles.rankNext}>
            {rp.next ? `${rp.toNext.toLocaleString()} pts to ${rp.next}` : 'Top rank reached — Chief Inspector'}
          </Text>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.section}>ACHIEVEMENTS</Text>
          <Text style={styles.count}>{unlockedCount}/{ACHIEVEMENTS.length}</Text>
        </View>

        {ACHIEVEMENTS.map((a) => {
          const got = unlocked.includes(a.id);
          return (
            <View key={a.id} style={[styles.row, got && styles.rowGot]}>
              <View style={[styles.icon, got && styles.iconGot]}>
                <FontAwesome5 name={got ? a.icon : 'lock'} size={16} color={got ? colors.accent : colors.textFaint} solid={got} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, !got && styles.titleLocked]}>{a.title}</Text>
                <Text style={styles.desc}>{a.description}</Text>
              </View>
              {got ? (
                <FontAwesome5 name="check-circle" size={18} color={colors.success} solid />
              ) : (
                <Text style={styles.lockedCoins}>+{a.coins} 🪙</Text>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  topTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 2 },
  content: { padding: spacing.lg, gap: spacing.md },
  rankCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.accentDim, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  rankRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rankKicker: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.textMuted, letterSpacing: 2 },
  rankName: { fontFamily: fonts.display, fontSize: 26, color: colors.text, letterSpacing: 1 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  rankNext: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  section: { fontFamily: fonts.display, fontSize: 15, color: colors.textMuted, letterSpacing: 3 },
  count: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.accent },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, opacity: 0.7 },
  rowGot: { opacity: 1, borderColor: colors.accentDim },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  iconGot: { backgroundColor: colors.accentSoft },
  title: { fontFamily: fonts.display, fontSize: 17, color: colors.text, letterSpacing: 0.5 },
  titleLocked: { color: colors.textMuted },
  desc: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, marginTop: 2, lineHeight: 15 },
  lockedCoins: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textFaint },
});
