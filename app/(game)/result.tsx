import { FontAwesome5 } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCaseById } from '../../src/data/cases';
import { computeResult, type Outcome } from '../../src/data/scoring';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, spacing } from '../../src/theme';

const PAPER = '#ECE4CE';
const INK = '#1a1308';

const META: Record<Outcome, { label: string; color: string }> = {
  full: { label: 'CASE SOLVED', color: '#2fae4e' },
  partial: { label: 'CASE CLOSED', color: colors.warning },
  wrong: { label: 'WRONG CALL', color: colors.stampRed },
};

function grade(o: Outcome, req: number, total: number, lies: number): string {
  if (o === 'wrong') return 'F';
  if (o === 'partial') return 'C';
  return req === total && lies > 0 ? 'A+' : 'A';
}

export default function ResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { suspect } = useLocalSearchParams<{ suspect: string }>();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const completeCase = useCaseStore((s) => s.completeCase);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const liesCaught = useEvidenceStore((s) => s.liesCaught);
  const addScore = usePlayerStore((s) => s.addScore);
  const recordSolve = usePlayerStore((s) => s.recordSolve);
  const detectiveName = usePlayerStore((s) => s.detectiveName);

  const result = useMemo(
    () => (detectiveCase && suspect ? computeResult(detectiveCase, suspect, collectedClueIds, liesCaught.length) : null),
    [detectiveCase, suspect, collectedClueIds, liesCaught.length],
  );

  const recorded = useRef(false);
  useEffect(() => {
    if (!result || !detectiveCase || recorded.current) return;
    recorded.current = true;
    completeCase(detectiveCase.id, result.correctSuspect, result.score);
    addScore(result.score);
    recordSolve(result.correctSuspect);
  }, [result, detectiveCase, completeCase, addScore, recordSolve]);

  if (!detectiveCase || !result) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>Nothing to show.</Text>
        <Pressable onPress={() => router.replace('/(game)')}><Text style={styles.link}>Back to cases</Text></Pressable>
      </View>
    );
  }

  const meta = META[result.outcome];
  const culprit = detectiveCase.characters.suspects.find((s) => s.id === result.culpritId);
  const g = grade(result.outcome, result.requiredFound, result.requiredTotal, result.liesCaught);

  const onShare = () => {
    Share.share({
      message:
        `🔍 SIGNAL NOIR — ${detectiveCase.title}\n${meta.label} · ${result.score} pts (${g})\n` +
        `Evidence ${result.requiredFound}/${result.requiredTotal} · Lies ${result.liesCaught}\nCan you solve it faster?`,
    }).catch(() => {});
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Text style={styles.brand}>VERDICT</Text>
        <Pressable onPress={() => router.replace('/(game)')} hitSlop={10} style={styles.close}><FontAwesome5 name="times" size={16} color={colors.textMuted} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
        <Text style={styles.fileClosed}>FILE #{409} — A · CLOSED</Text>
        <Animated.View entering={ZoomIn.duration(400)} style={[styles.verdictStamp, { borderColor: meta.color }]}>
          <Text style={[styles.verdictText, { color: meta.color }]}>{meta.label}</Text>
        </Animated.View>

        {/* Detective score badge */}
        <Animated.View entering={FadeInUp.delay(150).duration(350)} style={styles.scoreCard}>
          <View style={styles.gradeBadge}><Text style={styles.gradeText}>{g}</Text></View>
          <View style={styles.detRow}>
            <View style={styles.detMug}><FontAwesome5 name="user-secret" size={26} color="#6b6453" /></View>
            <View>
              <Text style={styles.detLabel}>LEAD DETECTIVE</Text>
              <Text style={styles.detName}>{detectiveName.toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.scoreHr} />
          <Text style={styles.finalLabel}>FINAL SCORE</Text>
          <Text style={styles.finalScore}>{result.score.toLocaleString()}</Text>
          <View style={styles.statRow}>
            <Stat value={`${result.requiredFound}/${result.requiredTotal}`} label="EVIDENCE FOUND" />
            <Stat value={`${result.liesCaught}`} label="LIES EXPOSED" />
            <Stat value={`${result.bonusFound}`} label="BONUS CLUES" />
          </View>
        </Animated.View>

        {/* The truth */}
        <Animated.View entering={FadeInUp.delay(280).duration(350)} style={styles.truth}>
          <Text style={styles.truthTitle}>THE TRUTH</Text>
          <View style={styles.truthHr} />
          {!result.correctSuspect && culprit && (
            <Text style={styles.culprit}>It was {culprit.name} — {culprit.relation}.</Text>
          )}
          <Text style={styles.ending}>{result.ending}</Text>
        </Animated.View>

        {/* Breakdown */}
        <View style={styles.breakdown}>
          <Text style={styles.breakHead}>SCORE BREAKDOWN</Text>
          {result.breakdown.map((b, i) => (
            <View key={i} style={styles.breakRow}>
              <Text style={styles.breakLabel}>{b.label}</Text>
              <Text style={[styles.breakAmt, { color: b.points < 0 ? colors.stampRed : colors.accent }]}>{b.points >= 0 ? '+' : ''}{b.points}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable onPress={onShare} style={styles.shareBtn}><Text style={styles.shareText}>SHARE RESULT</Text></Pressable>
        <Pressable onPress={() => router.replace('/(game)')} style={styles.nextBtn}><Text style={styles.nextText}>NEXT CASE</Text></Pressable>
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontFamily: fonts.mono },
  link: { color: colors.accent, fontFamily: fonts.monoBold },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  brand: { fontFamily: fonts.display, fontSize: 20, color: colors.text, letterSpacing: 2 },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg, alignItems: 'center', paddingTop: spacing.lg },
  fileClosed: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted, letterSpacing: 2 },
  verdictStamp: { borderWidth: 4, borderRadius: 6, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, transform: [{ rotate: '-7deg' }], marginVertical: spacing.sm },
  verdictText: { fontFamily: fonts.display, fontSize: 40, letterSpacing: 2 },
  scoreCard: { width: '100%', backgroundColor: PAPER, borderRadius: 6, padding: spacing.xl, alignItems: 'center' },
  gradeBadge: { position: 'absolute', top: 12, right: 12, width: 34, height: 34, borderRadius: 17, backgroundColor: '#1a1a1a', alignItems: 'center', justifyContent: 'center' },
  gradeText: { fontFamily: fonts.display, fontSize: 15, color: colors.accent },
  detRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, alignSelf: 'flex-start' },
  detMug: { width: 54, height: 60, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#cfc4a3' },
  detLabel: { fontFamily: fonts.mono, fontSize: 10, color: '#6b6453', letterSpacing: 1 },
  detName: { fontFamily: fonts.display, fontSize: 24, color: INK, letterSpacing: 0.5 },
  scoreHr: { height: 1, backgroundColor: '#cabfa0', alignSelf: 'stretch', marginVertical: spacing.md },
  finalLabel: { fontFamily: fonts.monoBold, fontSize: 11, color: '#6b6453', letterSpacing: 3 },
  finalScore: { fontFamily: fonts.display, fontSize: 56, color: INK },
  statRow: { flexDirection: 'row', justifyContent: 'space-around', alignSelf: 'stretch', marginTop: spacing.md, borderTopWidth: 1, borderTopColor: '#cabfa0', paddingTop: spacing.md },
  stat: { alignItems: 'center' },
  statVal: { fontFamily: fonts.display, fontSize: 22, color: INK },
  statLabel: { fontFamily: fonts.mono, fontSize: 9, color: '#6b6453', letterSpacing: 1, marginTop: 2 },
  truth: { width: '100%', backgroundColor: PAPER, borderRadius: 6, padding: spacing.lg },
  truthTitle: { fontFamily: fonts.display, fontSize: 22, color: INK, letterSpacing: 1 },
  truthHr: { height: 1, backgroundColor: '#cabfa0', marginVertical: spacing.sm },
  culprit: { fontFamily: fonts.monoBold, fontSize: 14, color: INK, marginBottom: spacing.xs },
  ending: { fontFamily: fonts.mono, fontSize: 13, color: INK, lineHeight: 20 },
  breakdown: { width: '100%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.lg, gap: spacing.sm },
  breakHead: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textMuted, letterSpacing: 2, marginBottom: spacing.xs },
  breakRow: { flexDirection: 'row', justifyContent: 'space-between' },
  breakLabel: { fontFamily: fonts.mono, fontSize: 13, color: colors.text },
  breakAmt: { fontFamily: fonts.monoBold, fontSize: 13 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  shareBtn: { flex: 1, backgroundColor: colors.surfaceHigh, borderRadius: 4, paddingVertical: spacing.lg, alignItems: 'center' },
  shareText: { fontFamily: fonts.display, fontSize: 15, color: colors.text, letterSpacing: 1 },
  nextBtn: { flex: 1, backgroundColor: colors.accent, borderRadius: 4, paddingVertical: spacing.lg, alignItems: 'center' },
  nextText: { fontFamily: fonts.display, fontSize: 15, color: '#0A0A0F', letterSpacing: 1 },
});
