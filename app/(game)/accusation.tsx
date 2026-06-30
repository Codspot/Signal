import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAsset } from '../../src/assets/registry';
import { getCaseById } from '../../src/data/cases';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { colors, fonts, spacing } from '../../src/theme';

export default function AccusationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const liesCaught = useEvidenceStore((s) => s.liesCaught);
  const [picked, setPicked] = useState<string | null>(null);

  const stats = useMemo(() => {
    if (!detectiveCase) return { pct: 0, reqFound: 0, reqTotal: 0, lies: 0, totalLies: 0 };
    const collected = new Set(collectedClueIds);
    const req = detectiveCase.solution.requiredClues;
    const reqFound = req.filter((id) => collected.has(id)).length;
    const totalLies = Object.values(detectiveCase.interrogation).flatMap((s) => s.questions).filter((q) => q.isLie).length;
    const pct = Math.round(((req.length ? reqFound / req.length : 0) * 0.7 + (totalLies ? liesCaught.length / totalLies : 0) * 0.3) * 100);
    return { pct, reqFound, reqTotal: req.length, lies: liesCaught.length, totalLies };
  }, [detectiveCase, collectedClueIds, liesCaught]);

  if (!detectiveCase) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>No active investigation.</Text>
        <Pressable onPress={() => router.replace('/(game)')}><Text style={styles.link}>Back to cases</Text></Pressable>
      </View>
    );
  }

  const bar = stats.pct < 34 ? colors.stampRed : stats.pct < 67 ? colors.warning : colors.success;

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}><FontAwesome5 name="arrow-left" size={18} color={colors.text} /></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.kicker}>SIGNAL NOIR</Text>
          <Text style={styles.topTitle}>THE ACCUSATION</Text>
        </View>
        <View style={{ width: 18 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
        {/* Case strength */}
        <View style={styles.strength}>
          <View style={styles.strengthHead}>
            <Text style={styles.strengthLabel}>CASE STRENGTH</Text>
            <Text style={[styles.pct, { color: bar }]}>{stats.pct}%</Text>
          </View>
          <View style={styles.track}><View style={[styles.fill, { width: `${stats.pct}%`, backgroundColor: bar }]} /></View>
          <View style={styles.subStats}>
            <View><Text style={styles.subLabel}>KEY EVIDENCE</Text><Text style={styles.subVal}>{stats.reqFound}/{stats.reqTotal} Found</Text></View>
            <View><Text style={styles.subLabel}>LIES EXPOSED</Text><Text style={styles.subVal}>{stats.lies}/{stats.totalLies} Broken</Text></View>
          </View>
        </View>

        <Text style={styles.q}>WHO IS THE CULPRIT?</Text>
        <Text style={styles.qSub}>Select the prime suspect based on your findings. This choice is final.</Text>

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
                <View style={styles.redact} />
              </View>
              <View style={[styles.radio, sel && styles.radioOn]}>{sel && <FontAwesome5 name="check" size={11} color="#0A0A0F" />}</View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable disabled={!picked} onPress={() => router.replace(`/(game)/result?suspect=${picked}`)} style={[styles.cta, !picked && styles.ctaOff]}>
          <Text style={[styles.ctaText, !picked && styles.ctaTextOff]}>{picked ? 'CLOSE THE CASE' : 'SELECT A SUSPECT'}</Text>
        </Pressable>
      </View>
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
  strength: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.lg, gap: spacing.sm },
  strengthHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strengthLabel: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textMuted, letterSpacing: 2 },
  pct: { fontFamily: fonts.display, fontSize: 26 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  subStats: { flexDirection: 'row', gap: spacing.xxl, marginTop: spacing.xs },
  subLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.textFaint, letterSpacing: 1 },
  subVal: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.text },
  q: { fontFamily: fonts.display, fontSize: 30, color: colors.text, letterSpacing: 1, marginTop: spacing.md },
  qSub: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted, lineHeight: 18, marginTop: -spacing.xs },
  suspect: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.md },
  suspectSel: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  mug: { width: 72, height: 80, backgroundColor: '#2a2a30', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: colors.surfaceHigh },
  mugImg: { width: '100%', height: '100%' },
  mugLines: { ...StyleSheet.absoluteFillObject, borderTopWidth: 20, borderBottomWidth: 20, borderColor: 'rgba(255,255,255,0.06)' },
  sName: { fontFamily: fonts.display, fontSize: 20, color: colors.text, letterSpacing: 0.5 },
  sRel: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, letterSpacing: 1, marginTop: 2 },
  redact: { width: 90, height: 9, backgroundColor: colors.surfaceHigh, marginTop: 6 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.textFaint, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  cta: { backgroundColor: colors.stampRed, borderRadius: 4, paddingVertical: spacing.lg, alignItems: 'center' },
  ctaOff: { backgroundColor: colors.surfaceHigh },
  ctaText: { fontFamily: fonts.display, fontSize: 18, color: '#fff', letterSpacing: 2 },
  ctaTextOff: { color: colors.textFaint },
});
