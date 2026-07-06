import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAsset } from '../../src/assets/registry';
import { getCaseById } from '../../src/data/cases';
import { extractClues } from '../../src/data/clues';
import type { DeductionChoice } from '../../src/data/caseSchema';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { colors, fonts, spacing } from '../../src/theme';

export default function AccusationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);

  const [picked, setPicked] = useState<string | null>(null);
  const [method, setMethod] = useState<string | null>(null);
  const [motive, setMotive] = useState<string | null>(null);
  const [proof, setProof] = useState<string[]>([]);

  // The evidence the player can cite is whatever they actually collected —
  // including red herrings. The game does not mark which ones matter.
  const collectedClues = useMemo(() => {
    if (!detectiveCase) return [];
    const map = extractClues(detectiveCase);
    return collectedClueIds.map((id) => map.get(id)).filter(Boolean) as NonNullable<
      ReturnType<typeof map.get>
    >[];
  }, [detectiveCase, collectedClueIds]);

  if (!detectiveCase) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>No active investigation.</Text>
        <Pressable onPress={() => router.replace('/(game)')}><Text style={styles.link}>Back to cases</Text></Pressable>
      </View>
    );
  }

  const { deduction } = detectiveCase.solution;
  const toggleProof = (id: string) =>
    setProof((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const [filing, setFiling] = useState(false);
  const ready = !!picked && !!method && !!motive && proof.length > 0;
  const submit = () => {
    if (!ready || filing) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setFiling(true);
    const params = new URLSearchParams({ suspect: picked!, method: method!, motive: motive!, proof: proof.join(',') });
    // a beat of drama before the verdict lands
    setTimeout(() => router.replace(`/(game)/result?${params.toString()}`), 1200);
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}><FontAwesome5 name="arrow-left" size={18} color={colors.text} /></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.kicker}>SIGNAL NOIR</Text>
          <Text style={styles.topTitle}>FILE YOUR VERDICT</Text>
        </View>
        <View style={{ width: 18 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]} showsVerticalScrollIndicator={false}>
        <Text style={styles.lede}>
          No one will tell you if you&apos;re right. Build the case yourself — name the culprit,
          how they did it, why, and the evidence that proves it.
        </Text>

        {/* 1 — WHO */}
        <Text style={styles.step}>01 · WHO DID IT</Text>
        {detectiveCase.characters.suspects.map((s) => {
          const photo = getAsset(s.photo);
          const sel = picked === s.id;
          return (
            <Pressable key={s.id} onPress={() => setPicked(s.id)} style={[styles.suspect, sel && styles.suspectSel]}>
              <View style={styles.mug}>
                {photo ? <Image source={photo} style={styles.mugImg} resizeMode="cover" /> : <FontAwesome5 name="user-secret" size={26} color={colors.textMuted} />}
                <View style={styles.mugLines} pointerEvents="none" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sName}>{s.name}</Text>
                <Text style={styles.sRel}>RELATION: {s.relation.toUpperCase()}</Text>
              </View>
              <View style={[styles.radio, sel && styles.radioOn]}>{sel && <FontAwesome5 name="check" size={11} color="#0A0A0F" />}</View>
            </Pressable>
          );
        })}

        {/* 2 — HOW */}
        <Text style={styles.step}>02 · HOW THEY DID IT</Text>
        <ChoiceGroup options={deduction.methodOptions} value={method} onPick={setMethod} />

        {/* 3 — WHY */}
        <Text style={styles.step}>03 · WHY THEY DID IT</Text>
        <ChoiceGroup options={deduction.motiveOptions} value={motive} onPick={setMotive} />

        {/* 4 — PROOF */}
        <Text style={styles.step}>04 · PROVE IT</Text>
        <Text style={styles.stepSub}>Cite the evidence that proves your case. Choose carefully — padding it with the wrong clues weakens the verdict.</Text>
        {collectedClues.length === 0 ? (
          <Text style={styles.noEvidence}>You collected no evidence. Go back and investigate.</Text>
        ) : (
          collectedClues.map((cl) => {
            const sel = proof.includes(cl.id);
            return (
              <Pressable key={cl.id} onPress={() => toggleProof(cl.id)} style={[styles.evidence, sel && styles.evidenceSel]}>
                <Text style={styles.evIcon}>{cl.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.evSource}>{cl.source.toUpperCase()}</Text>
                  <Text style={styles.evLabel} numberOfLines={2}>{cl.label}</Text>
                </View>
                <View style={[styles.check, sel && styles.checkOn]}>{sel && <FontAwesome5 name="thumbtack" size={11} color="#0A0A0F" />}</View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable disabled={!ready} onPress={submit} style={[styles.cta, !ready && styles.ctaOff]}>
          <Text style={[styles.ctaText, !ready && styles.ctaTextOff]}>{ready ? 'CLOSE THE CASE' : 'COMPLETE THE VERDICT'}</Text>
        </Pressable>
      </View>

      {filing && (
        <Animated.View entering={FadeIn.duration(180)} style={styles.filing}>
          <View style={styles.filingStamp}><Text style={styles.filingStampText}>VERDICT</Text></View>
          <Text style={styles.filingTitle}>FILING WITH THE DA…</Text>
          <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.md }} />
        </Animated.View>
      )}
    </View>
  );
}

function ChoiceGroup({
  options,
  value,
  onPick,
}: {
  options: DeductionChoice[];
  value: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <View style={{ gap: spacing.sm }}>
      {options.map((o) => {
        const sel = value === o.id;
        return (
          <Pressable key={o.id} onPress={() => onPick(o.id)} style={[styles.choice, sel && styles.choiceSel]}>
            <View style={[styles.dot, sel && styles.dotOn]} />
            <Text style={[styles.choiceText, sel && styles.choiceTextSel]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontFamily: fonts.mono },
  link: { color: colors.accent, fontFamily: fonts.monoBold },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  kicker: { fontFamily: fonts.monoBold, fontSize: 9, color: colors.accent, letterSpacing: 2 },
  topTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 2 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.md },
  lede: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  step: { fontFamily: fonts.display, fontSize: 16, color: colors.accent, letterSpacing: 2, marginTop: spacing.lg },
  stepSub: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, lineHeight: 17, marginTop: -spacing.xs },
  suspect: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.md },
  suspectSel: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  mug: { width: 60, height: 68, backgroundColor: '#2a2a30', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: colors.surfaceHigh },
  mugImg: { width: '100%', height: '100%' },
  mugLines: { ...StyleSheet.absoluteFillObject, borderTopWidth: 16, borderBottomWidth: 16, borderColor: 'rgba(255,255,255,0.06)' },
  sName: { fontFamily: fonts.display, fontSize: 19, color: colors.text, letterSpacing: 0.5 },
  sRel: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, letterSpacing: 1, marginTop: 2 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.textFaint, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingVertical: spacing.md, paddingHorizontal: spacing.md },
  choiceSel: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.textFaint },
  dotOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  choiceText: { flex: 1, fontFamily: fonts.mono, fontSize: 14, color: colors.textMuted },
  choiceTextSel: { color: colors.text, fontFamily: fonts.monoBold },
  noEvidence: { fontFamily: fonts.mono, fontSize: 13, color: colors.stampRed },
  evidence: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.md },
  evidenceSel: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  evIcon: { fontSize: 20 },
  evSource: { fontFamily: fonts.mono, fontSize: 9, color: colors.textFaint, letterSpacing: 1 },
  evLabel: { fontFamily: fonts.mono, fontSize: 13, color: colors.text, marginTop: 2 },
  check: { width: 24, height: 24, borderRadius: 4, borderWidth: 2, borderColor: colors.textFaint, alignItems: 'center', justifyContent: 'center' },
  checkOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  cta: { backgroundColor: colors.stampRed, borderRadius: 4, paddingVertical: spacing.lg, alignItems: 'center' },
  ctaOff: { backgroundColor: colors.surfaceHigh },
  ctaText: { fontFamily: fonts.display, fontSize: 18, color: '#fff', letterSpacing: 2 },
  filing: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,15,0.94)', alignItems: 'center', justifyContent: 'center' },
  filingStamp: { borderWidth: 4, borderColor: colors.stampRed, borderRadius: 6, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, transform: [{ rotate: '-8deg' }], marginBottom: spacing.xl },
  filingStampText: { fontFamily: fonts.display, fontSize: 40, color: colors.stampRed, letterSpacing: 3 },
  filingTitle: { fontFamily: fonts.mono, fontSize: 14, color: colors.textMuted, letterSpacing: 3 },
  ctaTextOff: { color: colors.textFaint },
});
