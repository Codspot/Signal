import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCaseById } from '../../src/data/cases';
import { achievementsFromResult, tryUnlock, type Achievement } from '../../src/data/achievements';
import { computeResult, type Outcome, type Verdict } from '../../src/data/scoring';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { useGameStore } from '../../src/stores/gameStore';
import { COIN_REWARDS, rankForScore, usePlayerStore } from '../../src/stores/playerStore';
import { useRewardStore } from '../../src/stores/rewardStore';
import { colors, fonts, spacing } from '../../src/theme';

const PAPER = '#ECE4CE';
const INK = '#1a1308';

const META: Record<Outcome, { label: string; color: string; headline: string; sub: string }> = {
  full: { label: 'CASE SOLVED', color: '#2fae4e', headline: 'KILLER NAMED, CASE CRACKED', sub: 'Lead detective files an airtight verdict.' },
  partial: { label: 'CASE CLOSED', color: colors.warning, headline: 'ARREST MADE — QUESTIONS LINGER', sub: 'The right collar, but the story has gaps.' },
  wrong: { label: 'WRONG CALL', color: colors.stampRed, headline: 'KILLER WALKS FREE', sub: 'Investigation falters; the real culprit slips away.' },
};

function grade(o: Outcome, lies: number): string {
  if (o === 'wrong') return 'F';
  if (o === 'partial') return 'C';
  return lies > 0 ? 'A+' : 'A';
}

export default function ResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { suspect, method, motive, proof } = useLocalSearchParams<{
    suspect: string;
    method?: string;
    motive?: string;
    proof?: string;
  }>();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const completeCase = useCaseStore((s) => s.completeCase);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const liesCaught = useEvidenceStore((s) => s.liesCaught);
  const addScore = usePlayerStore((s) => s.addScore);
  const earnCoins = usePlayerStore((s) => s.earnCoins);
  const recordSolve = usePlayerStore((s) => s.recordSolve);
  const detectiveName = usePlayerStore((s) => s.detectiveName);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);

  const result = useMemo(() => {
    if (!detectiveCase || !suspect) return null;
    const verdict: Verdict = {
      accusedId: suspect,
      methodId: method ?? null,
      motiveId: motive ?? null,
      evidenceIds: proof ? proof.split(',').filter(Boolean) : [],
    };
    return computeResult(detectiveCase, verdict, collectedClueIds, liesCaught.length);
  }, [detectiveCase, suspect, method, motive, proof, collectedClueIds, liesCaught.length]);

  const [unlocked, setUnlocked] = useState<Achievement[]>([]);
  const recorded = useRef(false);
  useEffect(() => {
    if (!result || !detectiveCase || recorded.current) return;
    recorded.current = true;
    const rankBefore = rankForScore(usePlayerStore.getState().totalScore);
    completeCase(detectiveCase.id, result.correctSuspect, result.score);
    addScore(result.score);

    // scaled coin payout: base for the right culprit, big bonus for a perfect verdict
    let earned = 0;
    if (result.correctSuspect) {
      earned = COIN_REWARDS.caseSolved + (result.outcome === 'full' ? COIN_REWARDS.fullSolveBonus : 0);
      earnCoins(earned);
    }
    recordSolve(result.correctSuspect);

    // celebration: coin reward burst, then a rank-up flash if it changed
    if (earned) {
      setTimeout(() => useRewardStore.getState().show({ kind: 'coins', amount: earned }), 700);
      const rankAfter = rankForScore(usePlayerStore.getState().totalScore);
      if (rankAfter !== rankBefore) setTimeout(() => useRewardStore.getState().show({ kind: 'achievement', label: `RANK: ${rankAfter.toUpperCase()}` }), 1900);
    }

    // verdict slam — a beat of feedback as the stamp lands
    if (hapticsEnabled) {
      const fb = result.outcome === 'full' ? Haptics.NotificationFeedbackType.Success
        : result.outcome === 'partial' ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Error;
      Haptics.notificationAsync(fb).catch(() => {});
    }

    // achievement checks
    const totalLies = Object.values(detectiveCase.interrogation).flatMap((s) => s.questions).filter((q) => q.isLie).length;
    const bonusTotal = detectiveCase.solution.bonusClues.length;
    const newly = achievementsFromResult(result, { totalLies, bonusTotal })
      .map((id) => tryUnlock(id))
      .filter(Boolean) as Achievement[];
    if (newly.length) setUnlocked(newly);
  }, [result, detectiveCase, completeCase, addScore, earnCoins, recordSolve]);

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
  const g = grade(result.outcome, result.liesCaught);

  const proofLabel =
    result.redHerringsCited > 0
      ? `${result.proofCited}/${result.proofTotal} solid · ${result.redHerringsCited} red herring${result.redHerringsCited > 1 ? 's' : ''}`
      : `${result.proofCited}/${result.proofTotal} solid`;
  const verdictAxes = [
    { label: 'CULPRIT', ok: result.correctSuspect, detail: result.correctSuspect ? 'Correct' : 'Wrong person' },
    { label: 'METHOD', ok: result.methodCorrect, detail: result.methodCorrect ? 'Correct' : 'Wrong' },
    { label: 'MOTIVE', ok: result.motiveCorrect, detail: result.motiveCorrect ? 'Correct' : 'Wrong' },
    { label: 'PROOF', ok: result.proofCited === result.proofTotal && result.redHerringsCited === 0, detail: proofLabel },
  ];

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
        {/* Newspaper headline reveal */}
        <Animated.View entering={FadeIn.duration(500)} style={styles.paperWrap}>
          <View style={styles.mastheadRow}>
            <View style={styles.rule} />
            <Text style={styles.masthead}>THE CITY SIGNAL</Text>
            <View style={styles.rule} />
          </View>
          <Text style={styles.dateline}>LATE EDITION · CRIME DESK</Text>
          <View style={styles.thickRule} />
          <Text style={styles.headline}>{meta.headline}</Text>
          <Text style={styles.subhead}>{meta.sub}</Text>
        </Animated.View>

        <Animated.View entering={ZoomIn.springify().damping(9).mass(0.6).duration(500)} style={[styles.verdictStamp, { borderColor: meta.color }]}>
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

        {/* Verdict review — how well the player reasoned, axis by axis */}
        <Animated.View entering={FadeInUp.delay(220).duration(350)} style={styles.verdictReview}>
          <Text style={styles.breakHead}>YOUR VERDICT</Text>
          {verdictAxes.map((a) => (
            <View key={a.label} style={styles.axisRow}>
              <FontAwesome5 name={a.ok ? 'check-circle' : 'times-circle'} size={14} color={a.ok ? '#2fae4e' : colors.stampRed} solid />
              <Text style={styles.axisLabel}>{a.label}</Text>
              <Text style={[styles.axisDetail, { color: a.ok ? colors.text : colors.textMuted }]}>{a.detail}</Text>
            </View>
          ))}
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

        {/* Achievements unlocked */}
        {unlocked.length > 0 && (
          <Animated.View entering={FadeInUp.delay(360).duration(350)} style={styles.achWrap}>
            <Text style={styles.achHead}>ACHIEVEMENTS UNLOCKED</Text>
            {unlocked.map((a) => (
              <View key={a.id} style={styles.achRow}>
                <View style={styles.achIcon}><FontAwesome5 name={a.icon} size={15} color={colors.accent} solid /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.achTitle}>{a.title}</Text>
                  <Text style={styles.achDesc}>{a.description}</Text>
                </View>
                <Text style={styles.achCoins}>+{a.coins} 🪙</Text>
              </View>
            ))}
          </Animated.View>
        )}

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
  paperWrap: { width: '100%', backgroundColor: PAPER, borderRadius: 4, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: '#cabfa0' },
  mastheadRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'stretch' },
  rule: { flex: 1, height: 2, backgroundColor: INK },
  masthead: { fontFamily: fonts.display, fontSize: 22, color: INK, letterSpacing: 2 },
  dateline: { fontFamily: fonts.mono, fontSize: 9, color: '#6b6453', letterSpacing: 3, marginTop: 4 },
  thickRule: { height: 3, backgroundColor: INK, alignSelf: 'stretch', marginVertical: spacing.sm },
  headline: { fontFamily: fonts.display, fontSize: 26, color: INK, letterSpacing: 0.5, textAlign: 'center', lineHeight: 28 },
  subhead: { fontFamily: fonts.mono, fontSize: 12, color: '#3a3320', fontStyle: 'italic', textAlign: 'center', marginTop: spacing.xs },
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
  achWrap: { width: '100%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.accentDim, borderRadius: 6, padding: spacing.lg, gap: spacing.sm },
  achHead: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.accent, letterSpacing: 2, marginBottom: spacing.xs },
  achRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  achIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  achTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.text, letterSpacing: 0.5 },
  achDesc: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, marginTop: 1 },
  achCoins: { fontFamily: fonts.monoBold, fontSize: 13, color: '#FFD56B' },
  verdictReview: { width: '100%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.lg, gap: spacing.sm },
  axisRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  axisLabel: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textMuted, letterSpacing: 1, width: 72 },
  axisDetail: { flex: 1, fontFamily: fonts.mono, fontSize: 13 },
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
