import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { getAsset } from '../../../src/assets/registry';
import { DeviceShell } from '../../../src/components/device/DeviceShell';
import { useClueCollector } from '../../../src/components/phone/ClueCollector';
import type { CctvFootage } from '../../../src/data/caseSchema';
import { getCaseById } from '../../../src/data/cases';
import { useCaseStore } from '../../../src/stores/caseStore';
import { useEvidenceStore } from '../../../src/stores/evidenceStore';
import { colors, fonts, spacing } from '../../../src/theme';

const PAPER = '#ECE4CE';
const INK = '#1a1308';

export default function CctvScreen() {
  const router = useRouter();
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const cctv = activeCaseId ? getCaseById(activeCaseId)?.devices.cctv : undefined;

  return (
    <DeviceShell title="CCTV Footage" onBack={() => router.back()}>
      <CctvBody footage={cctv?.footage ?? []} />
    </DeviceShell>
  );
}

function CctvBody({ footage }: { footage: CctvFootage[] }) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);
  const [full, setFull] = useState<CctvFootage | null>(null);

  if (footage.length === 0) return <Text style={styles.note}>No footage for this case.</Text>;

  return (
    <>
      {footage.map((f, i) => {
        const src = getAsset(f.file);
        const isFound = f.clueId ? found.includes(f.clueId) : false;
        return (
          <View key={i} style={styles.block}>
            <Pressable
              onPress={() => setFull(f)}
              onLongPress={() => f.clueId && promptCollect(f.clueId, f.clueText, `CCTV · ${f.location}`)}
              delayLongPress={300}
              style={styles.monitor}
            >
              {src ? <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <View style={[StyleSheet.absoluteFill, styles.noSignal]}><Text style={styles.noSignalText}>NO SIGNAL</Text></View>}
              <View style={styles.scan} />
              <View style={styles.rec}><View style={styles.recDot} /><Text style={styles.recText}>REC</Text></View>
              <Text style={styles.ts}>{f.timestamp}</Text>
              <Text style={styles.cam}>CAM 04 · {f.location.toUpperCase()}</Text>
              <View style={styles.playWrap}><View style={styles.playBtn}><FontAwesome5 name="expand" size={16} color="#fff" /></View><Text style={styles.playLabel}>STILL FRAME · TAP TO ENLARGE</Text></View>
              {isFound && <View style={styles.loggedBadge}><FontAwesome5 name="check" size={9} color="#fff" /></View>}
            </Pressable>

            <View style={styles.report}>
              <View style={styles.confStamp}><Text style={styles.confText}>CONFIDENTIAL</Text></View>
              <Text style={styles.reportTitle}>ANALYSIS REPORT</Text>
              <Text style={styles.reportMeta}>OP: REYNOLDS · CAM 04</Text>
              <View style={styles.reportHr} />
              <Text style={styles.reportBody}>Timestamp <Text style={styles.hl}>{f.timestamp}</Text>. {f.clueText ?? 'Subject identified at the scene.'} Recommend cross-referencing with registered vehicles.</Text>
              <Text style={styles.reportRedact}>Plate partially visible: XKJ-██ ████</Text>
              <Text style={styles.hint}><FontAwesome5 name="fingerprint" size={11} color={colors.accent} />  Hold the footage to log it as evidence</Text>
            </View>
          </View>
        );
      })}

      {/* Fullscreen viewer */}
      <Modal visible={!!full} transparent animationType="fade" onRequestClose={() => setFull(null)} statusBarTranslucent>
        <View style={styles.viewer}>
          <Pressable style={styles.viewerClose} onPress={() => setFull(null)} hitSlop={12}><FontAwesome5 name="times" size={20} color="#fff" /></Pressable>
          {full && (
            <Pressable
              style={styles.viewerImgWrap}
              onLongPress={() => full.clueId && promptCollect(full.clueId, full.clueText, `CCTV · ${full.location}`)}
              delayLongPress={300}
            >
              {getAsset(full.file) ? <Image source={getAsset(full.file)!} style={styles.viewerImg} resizeMode="contain" /> : <Text style={styles.noSignalText}>NO SIGNAL</Text>}
              <View style={styles.scan} pointerEvents="none" />
              <View style={[styles.rec, { top: 16 }]}><View style={styles.recDot} /><Text style={styles.recText}>REC</Text></View>
              <Text style={[styles.ts, { top: 16 }]}>{full.timestamp}</Text>
            </Pressable>
          )}
          <Text style={styles.viewerHint}>{full?.location} · still frame (no video) · hold to log as evidence</Text>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.textMuted, fontFamily: fonts.mono, textAlign: 'center', marginTop: spacing.xxl },
  block: { gap: spacing.md },
  monitor: { aspectRatio: 16 / 9, backgroundColor: '#0c0c0c', borderRadius: 4, overflow: 'hidden', justifyContent: 'center' },
  noSignal: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' },
  noSignalText: { color: '#444', fontFamily: fonts.monoBold, letterSpacing: 2 },
  scan: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.12)' },
  rec: { position: 'absolute', top: 8, left: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.stampRed },
  recText: { color: colors.stampRed, fontFamily: fonts.monoBold, fontSize: 12, letterSpacing: 1 },
  ts: { position: 'absolute', top: 8, right: 10, color: '#7CFC8A', fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1 },
  cam: { position: 'absolute', bottom: 10, left: 10, color: 'rgba(255,255,255,0.85)', fontFamily: fonts.monoBold, fontSize: 11, letterSpacing: 1 },
  playWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 6 },
  playBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  playLabel: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1 },
  loggedBadge: { position: 'absolute', top: 8, right: 70, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  report: { backgroundColor: PAPER, borderRadius: 3, padding: spacing.lg },
  confStamp: { position: 'absolute', top: 10, right: 10, borderWidth: 2, borderColor: colors.stampRed, borderRadius: 3, paddingHorizontal: 6, transform: [{ rotate: '-8deg' }] },
  confText: { fontFamily: fonts.display, fontSize: 14, color: colors.stampRed, letterSpacing: 1 },
  reportTitle: { fontFamily: fonts.display, fontSize: 22, color: INK, letterSpacing: 1 },
  reportMeta: { fontFamily: fonts.monoBold, fontSize: 11, color: '#6b6453', letterSpacing: 1, marginTop: 2 },
  reportHr: { height: 1, backgroundColor: INK, marginVertical: spacing.sm },
  reportBody: { fontFamily: fonts.mono, fontSize: 13, color: INK, lineHeight: 20 },
  hl: { backgroundColor: '#e8d98a', fontFamily: fonts.monoBold },
  reportRedact: { fontFamily: fonts.mono, fontSize: 12, color: INK, marginTop: spacing.sm },
  hint: { fontFamily: fonts.mono, fontSize: 11, color: '#6b6453', textAlign: 'center', marginTop: spacing.md },
  viewer: { flex: 1, backgroundColor: '#000', justifyContent: 'center' },
  viewerClose: { position: 'absolute', top: 44, right: 20, zIndex: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(40,40,45,0.7)', alignItems: 'center', justifyContent: 'center' },
  viewerImgWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  viewerImg: { width: '100%', height: '100%' },
  viewerHint: { position: 'absolute', bottom: 40, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.7)', fontFamily: fonts.mono, fontSize: 12 },
});
