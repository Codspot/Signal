import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAsset } from '../../src/assets/registry';
import { HintButton } from '../../src/components/ui/HintButton';
import { HowToPlayModal } from '../../src/components/ui/HowToPlayModal';
import { Stamp } from '../../src/components/ui/Stamp';
import { caseNumberOf, getCaseById } from '../../src/data/cases';
import { tap } from '../../src/services/feedback';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { useGameStore } from '../../src/stores/gameStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, radius, spacing } from '../../src/theme';

export default function DeviceHubScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const clueCount = collectedClueIds.length;
  const coins = usePlayerStore((s) => s.coins);

  const required = detectiveCase?.solution.requiredClues ?? [];
  const totalRequired = required.length || 1;
  const foundRequired = required.filter((id) => collectedClueIds.includes(id)).length;
  const pct = Math.min(1, foundRequired / totalRequired);
  const caseReady = totalRequired > 0 && foundRequired >= totalRequired;
  const hasOnboarded = useGameStore((s) => s.hasOnboarded);
  const completeOnboarding = useGameStore((s) => s.completeOnboarding);
  const [showCoach, setShowCoach] = useState(!hasOnboarded);

  if (!detectiveCase) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>No active investigation.</Text>
        <Pressable onPress={() => router.replace('/(game)')}><Text style={styles.link}>Back to cases</Text></Pressable>
      </View>
    );
  }

  const devices = detectiveCase.devices;
  const cctvCover = getAsset('evidence/cctv_industrial.png');

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={() => router.replace('/(game)')} hitSlop={10} style={styles.back}>
          <FontAwesome5 name="arrow-left" size={16} color={colors.accent} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.caseNo}>CASE FILE #{caseNumberOf(detectiveCase)}</Text>
          <Text style={styles.caseTitle} numberOfLines={1}>{detectiveCase.title}</Text>
        </View>
        <Pressable onPress={() => router.push('/(game)/coins')} style={styles.coinChip}>
          <Text style={styles.coinChipText}>{coins}</Text>
          <Text style={styles.coinChipIcon}>🪙</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]} showsVerticalScrollIndicator={false}>
        {/* Case progress — the completion drive that keeps players digging */}
        <View style={[styles.progressCard, caseReady && styles.progressReady]}>
          <View style={styles.progressTop}>
            <Text style={styles.progressLabel}>{caseReady ? 'CASE READY' : 'BUILDING THE CASE'}</Text>
            <Text style={styles.progressCount}>{foundRequired}/{totalRequired} KEY LEADS</Text>
          </View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${pct * 100}%` }, caseReady && styles.progressFillReady]} /></View>
          <Text style={styles.progressHint}>{
            caseReady ? "You have what you need. Name the killer." :
            foundRequired === 0 ? 'Dig through the devices — hold anything suspicious to log it.' :
            "You're onto something. Keep pulling the thread."
          }</Text>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.section}>SEIZED ASSETS</Text>
          <View style={styles.rule} />
          <HintButton />
        </View>

        <View style={styles.grid}>
          {devices.phone && (
            <PaperTile onPress={() => router.push('/(game)/device/phone')} stamp={<Stamp label="SEIZED" variant="red" size="sm" rotate={8} />}>
              <View style={styles.tileIconBox}><FontAwesome5 name="mobile-alt" size={26} color="#1a1a1a" /></View>
              <Text style={styles.tileTitle}>VICTIM'S{'\n'}PHONE</Text>
              <Text style={styles.tileSub}>TAP TO EXAMINE</Text>
            </PaperTile>
          )}
          {devices.bank && (
            <PaperTile onPress={() => router.push('/(game)/device/bank')} stamp={<Stamp label="LOCKED" variant="blue" size="sm" rotate={-6} />}>
              <View style={styles.tileIconBox}><FontAwesome5 name="university" size={26} color="#1a1a1a" /></View>
              <Text style={styles.tileTitle}>BANK{'\n'}RECORDS</Text>
              <Text style={styles.tileSub}>ACCT: ●●●●</Text>
            </PaperTile>
          )}
          {devices.cctv && (
            <PaperTile onPress={() => router.push('/(game)/device/cctv')}>
              <View style={styles.cctvDot} />
              <View style={styles.cctvFrame}>
                {cctvCover ? <Image source={cctvCover} style={styles.cctvImg} resizeMode="cover" /> : <FontAwesome5 name="video" size={22} color="#1a1a1a" />}
              </View>
              <Text style={styles.tileTitle}>CCTV{'\n'}FOOTAGE</Text>
              <Text style={styles.tileSub}>23:42 PM</Text>
            </PaperTile>
          )}
          {devices.locker && (
            <PaperTile onPress={() => router.push('/(game)/device/locker')} stamp={<Stamp label={devices.locker.locked ? 'LOCKED' : 'SEALED'} variant="yellow" size="sm" rotate={7} />}>
              <View style={styles.tileIconBox}><FontAwesome5 name="lock" size={24} color="#1a1a1a" /></View>
              <Text style={styles.tileTitle}>THE{'\n'}LOCKER</Text>
              <Text style={styles.tileSub}>{devices.locker.locked ? 'COMBINATION' : `${devices.locker.items.length} ITEMS`}</Text>
            </PaperTile>
          )}
          {/* Interrogate (dark tile) */}
          <Pressable onPress={() => router.push('/(game)/interrogation')} style={({ pressed }) => [styles.darkTile, pressed && styles.pressed]}>
            <View style={styles.darkIcon}><FontAwesome5 name="user-secret" size={24} color={colors.textMuted} /></View>
            <Text style={styles.darkTitle}>INTERROGATE{'\n'}SUSPECT</Text>
            <Text style={styles.available}>AVAILABLE</Text>
          </Pressable>
        </View>

        {/* Case files — the files ON people, read before the first question */}
        <Pressable onPress={() => { tap(); router.push('/(game)/dossiers'); }} style={({ pressed }) => [styles.filesBar, pressed && styles.pressed]}>
          <View style={styles.filesIcon}><FontAwesome5 name="folder-open" size={18} color={colors.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.filesTitle}>CASE FILES</Text>
            <Text style={styles.filesSub}>
              VICTIM + {detectiveCase.characters.suspects.length} SUSPECT FILES · STATEMENTS, RECORDS
            </Text>
          </View>
          <FontAwesome5 name="chevron-right" size={16} color={colors.textMuted} />
        </Pressable>

        {/* Evidence board bar */}
        <Pressable onPress={() => router.push('/(game)/evidence')} style={({ pressed }) => [styles.boardBar, pressed && styles.pressed]}>
          <View style={styles.boardIcon}><FontAwesome5 name="map-pin" size={20} color={colors.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.boardTitle}>EVIDENCE BOARD</Text>
            <Text style={styles.boardSub}>CONNECT THE DOTS ({clueCount} ITEMS)</Text>
          </View>
          <FontAwesome5 name="chevron-right" size={16} color={colors.ink} />
        </Pressable>

      </ScrollView>

      {/* Accuse */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable onPress={() => router.push('/(game)/accusation')} style={({ pressed }) => [styles.accuse, pressed && styles.pressed]}>
          <FontAwesome5 name="gavel" size={16} color="#fff" />
          <Text style={styles.accuseText}>MAKE ACCUSATION</Text>
        </Pressable>
      </View>

      <HowToPlayModal visible={showCoach} onClose={() => { setShowCoach(false); completeOnboarding(); }} />
    </View>
  );
}

function PaperTile({ children, stamp, onPress }: { children: React.ReactNode; stamp?: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [styles.paperTile, pressed && styles.pressed]}>
      <View style={styles.clip} />
      {stamp && <View style={styles.tileStamp}>{stamp}</View>}
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontFamily: fonts.mono },
  link: { color: colors.accent, fontFamily: fonts.monoBold },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { padding: 4 },
  caseNo: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.textMuted, letterSpacing: 1.5 },
  caseTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 1 },
  clueChip: { borderWidth: 1, borderColor: colors.accentDim, borderRadius: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  clueChipText: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.accent, letterSpacing: 1, textAlign: 'right' },
  coinChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: 'rgba(255,213,107,0.4)', borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  coinChipText: { fontFamily: fonts.monoBold, fontSize: 14, color: '#FFD56B' },
  coinChipIcon: { fontSize: 13 },
  content: { padding: spacing.lg, gap: spacing.lg },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rule: { flex: 1, height: 1, backgroundColor: colors.border },
  section: { fontFamily: fonts.display, fontSize: 15, color: colors.textMuted, letterSpacing: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  paperTile: { width: '47.5%', aspectRatio: 0.95, backgroundColor: colors.paper, borderRadius: 6, padding: spacing.md, justifyContent: 'center', gap: 8 },
  pressed: { opacity: 0.85 },
  clip: { position: 'absolute', top: -6, left: 14, width: 9, height: 24, borderRadius: 5, borderWidth: 2, borderColor: '#9a9a9a', transform: [{ rotate: '8deg' }] },
  tileStamp: { position: 'absolute', top: 10, right: 8 },
  tileIconBox: { width: 52, height: 52, borderRadius: 8, backgroundColor: '#e8dfc2', alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontFamily: fonts.display, fontSize: 16, color: '#1a1a1a', letterSpacing: 0.5, lineHeight: 18 },
  tileSub: { fontFamily: fonts.mono, fontSize: 10, color: '#6b6453', letterSpacing: 1 },
  cctvDot: { position: 'absolute', top: 12, left: '50%', width: 10, height: 10, borderRadius: 5, backgroundColor: colors.stampRed },
  cctvFrame: { width: 64, height: 44, backgroundColor: '#fff', padding: 3 },
  cctvImg: { width: '100%', height: '100%' },
  darkTile: { width: '47.5%', aspectRatio: 0.95, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.md, justifyContent: 'center', gap: 8, alignItems: 'flex-start' },
  darkIcon: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  darkTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.text, letterSpacing: 0.5, lineHeight: 18 },
  available: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.accent, letterSpacing: 1 },
  filesBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.lg },
  filesIcon: { width: 44, height: 44, borderRadius: 6, borderWidth: 1, borderColor: colors.accentDim, alignItems: 'center', justifyContent: 'center' },
  filesTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 1 },
  filesSub: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 1 },
  boardBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.paper, borderRadius: 6, padding: spacing.lg },
  boardIcon: { width: 44, height: 44, borderRadius: 6, backgroundColor: '#1a1a1a', alignItems: 'center', justifyContent: 'center' },
  boardTitle: { fontFamily: fonts.display, fontSize: 18, color: '#1a1a1a', letterSpacing: 1 },
  boardSub: { fontFamily: fonts.mono, fontSize: 11, color: '#6b6453', letterSpacing: 1 },
  timelineBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.lg },
  timelineIcon: { width: 44, height: 44, borderRadius: 6, borderWidth: 1, borderColor: colors.accentDim, alignItems: 'center', justifyContent: 'center' },
  timelineTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 1 },
  timelineSub: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 1 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  progressCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.lg, gap: spacing.sm },
  progressReady: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  progressTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressLabel: { fontFamily: fonts.display, fontSize: 15, color: colors.text, letterSpacing: 1.5 },
  progressCount: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.accent, letterSpacing: 1 },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.textMuted },
  progressFillReady: { backgroundColor: colors.accent },
  progressHint: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  accuse: { backgroundColor: colors.stampRed, borderRadius: 4, paddingVertical: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  accuseText: { fontFamily: fonts.display, fontSize: 18, color: '#fff', letterSpacing: 2 },
});
