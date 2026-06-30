import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HintButton } from '../../src/components/ui/HintButton';
import { getCaseById } from '../../src/data/cases';
import { buildTimeline, type TimelineRow } from '../../src/data/timeline';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { colors, fonts, spacing } from '../../src/theme';

export default function TimelineScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);

  const model = useMemo(
    () => (detectiveCase ? buildTimeline(detectiveCase, collectedClueIds) : null),
    [detectiveCase, collectedClueIds],
  );

  if (!detectiveCase || !model) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>No active investigation.</Text>
        <Pressable onPress={() => router.replace('/(game)')}><Text style={styles.link}>Back to cases</Text></Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}><FontAwesome5 name="arrow-left" size={18} color={colors.text} /></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.kicker}>RECONSTRUCTION</Text>
          <Text style={styles.topTitle}>CASE TIMELINE</Text>
        </View>
        <HintButton compact />
      </View>

      {model.rows.length === 0 ? (
        <View style={[styles.center, { flex: 1 }]}>
          <FontAwesome5 name="stream" size={36} color={colors.surfaceHigh} />
          <Text style={styles.empty}>No timeline for this case yet.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]} showsVerticalScrollIndicator={false}>
          {model.conflicts > 0 && (
            <View style={styles.banner}>
              <FontAwesome5 name="exclamation-triangle" size={12} color={colors.stampRed} />
              <Text style={styles.bannerText}>
                {model.conflicts} contradiction{model.conflicts > 1 ? 's' : ''} between testimony and evidence. Press it in interrogation.
              </Text>
            </View>
          )}
          {model.rows.map((row, i) => (
            <Row key={row.event.id} row={row} index={i} last={i === model.rows.length - 1} />
          ))}
          {model.lockedCount > 0 && (
            <Text style={styles.footHint}>{model.lockedCount} gap{model.lockedCount > 1 ? 's' : ''} in the timeline — keep investigating to fill them.</Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function Row({ row, index, last }: { row: TimelineRow; index: number; last: boolean }) {
  const { event, locked, contradicted, conflictWith } = row;
  const isClaim = !!event.claimBy;
  const dotColor = locked ? colors.surfaceHigh : contradicted ? colors.stampRed : isClaim ? colors.warning : colors.accent;

  return (
    <Animated.View entering={FadeInDown.delay(index * 40).duration(220)} style={styles.row}>
      {/* spine + node */}
      <View style={styles.spineCol}>
        <View style={[styles.node, { borderColor: dotColor, backgroundColor: locked ? 'transparent' : dotColor }]} />
        {!last && <View style={styles.spine} />}
      </View>

      {/* card */}
      <View style={styles.cardCol}>
        <Text style={[styles.time, locked && styles.timeLocked]}>{locked ? '— : — —' : event.time}</Text>

        {locked ? (
          <View style={styles.lockedCard}>
            <FontAwesome5 name="lock" size={11} color={colors.textFaint} />
            <Text style={styles.lockedText}>EVIDENCE NOT YET FOUND</Text>
          </View>
        ) : (
          <View style={[
            styles.card,
            isClaim && styles.cardClaim,
            contradicted && styles.cardConflict,
          ]}>
            <View style={styles.cardHead}>
              {event.source && (
                <Text style={[styles.source, isClaim && { color: colors.warning }]}>{event.source}</Text>
              )}
              {contradicted && (
                <View style={styles.conflictTag}>
                  <Text style={styles.conflictTagText}>CONTRADICTION</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, isClaim && styles.labelClaim]}>{event.label}</Text>
            {event.place && (
              <View style={styles.placeRow}>
                <FontAwesome5 name="map-marker-alt" size={9} color={colors.textMuted} />
                <Text style={styles.place}>{event.place}</Text>
              </View>
            )}
            {contradicted && conflictWith && (
              <Text style={styles.conflictNote}>⚠ Conflicts with the {isClaim ? 'evidence' : 'statement'} at {conflictWith}</Text>
            )}
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontFamily: fonts.mono },
  link: { color: colors.accent, fontFamily: fonts.monoBold },
  empty: { color: colors.textMuted, fontFamily: fonts.mono, marginTop: spacing.sm },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  kicker: { fontFamily: fonts.monoBold, fontSize: 9, color: colors.accent, letterSpacing: 2 },
  topTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 2 },
  conflictChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: colors.border, borderRadius: 4, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  conflictNum: { fontFamily: fonts.monoBold, fontSize: 13 },
  content: { padding: spacing.lg, paddingTop: spacing.lg },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: 'rgba(220,38,38,0.1)', borderWidth: 1, borderColor: 'rgba(220,38,38,0.4)', borderRadius: 6, padding: spacing.md, marginBottom: spacing.lg },
  bannerText: { flex: 1, fontFamily: fonts.mono, fontSize: 12, color: '#f2b8b8', lineHeight: 17 },
  row: { flexDirection: 'row', gap: spacing.md },
  spineCol: { width: 18, alignItems: 'center' },
  node: { width: 16, height: 16, borderRadius: 8, borderWidth: 3, marginTop: 22 },
  spine: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 4, marginBottom: -spacing.md },
  cardCol: { flex: 1, paddingBottom: spacing.lg },
  time: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.accent, letterSpacing: 1, marginBottom: 5 },
  timeLocked: { color: colors.textFaint },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.md, gap: 6 },
  cardClaim: { backgroundColor: 'rgba(234,179,8,0.06)', borderColor: 'rgba(234,179,8,0.35)' },
  cardConflict: { borderColor: colors.stampRed, borderWidth: 1.5 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  source: { fontFamily: fonts.monoBold, fontSize: 9, color: colors.textMuted, letterSpacing: 1.5 },
  conflictTag: { borderWidth: 1, borderColor: colors.stampRed, borderRadius: 2, paddingHorizontal: 5, paddingVertical: 1, transform: [{ rotate: '-3deg' }] },
  conflictTagText: { fontFamily: fonts.display, fontSize: 9, color: colors.stampRed, letterSpacing: 1 },
  label: { fontFamily: fonts.mono, fontSize: 13, color: colors.text, lineHeight: 19 },
  labelClaim: { fontStyle: 'italic', color: '#f0e2bd' },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  place: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, letterSpacing: 0.5 },
  conflictNote: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.stampRed, marginTop: 2 },
  lockedCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', borderRadius: 6, padding: spacing.md, backgroundColor: 'rgba(255,255,255,0.015)' },
  lockedText: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.textFaint, letterSpacing: 1.5 },
  footHint: { fontFamily: fonts.mono, fontSize: 11, color: colors.textFaint, textAlign: 'center', marginTop: spacing.sm, lineHeight: 16 },
});
