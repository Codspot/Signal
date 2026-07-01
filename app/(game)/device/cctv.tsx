import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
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
            <Pressable onPress={() => setFull(f)} style={styles.monitor}>
              {src ? <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <View style={[StyleSheet.absoluteFill, styles.noSignal]}><Text style={styles.noSignalText}>NO SIGNAL</Text></View>}
              <View style={styles.scan} />
              <View style={styles.rec}><View style={styles.recDot} /><Text style={styles.recText}>REC</Text></View>
              <Text style={styles.ts}>{f.timestamp}</Text>
              <Text style={styles.cam}>CAM 04 · {f.location.toUpperCase()}</Text>
              <View style={styles.playWrap}><View style={styles.playBtn}><FontAwesome5 name="expand" size={16} color="#fff" /></View><Text style={styles.playLabel}>TAP TO REVIEW</Text></View>
              {isFound && <View style={styles.loggedBadge}><FontAwesome5 name="check" size={9} color="#fff" /></View>}
            </Pressable>

            <View style={styles.report}>
              <View style={styles.confStamp}><Text style={styles.confText}>CONFIDENTIAL</Text></View>
              <Text style={styles.reportTitle}>ANALYSIS REPORT</Text>
              <Text style={styles.reportMeta}>OP: REYNOLDS · CAM 04</Text>
              <View style={styles.reportHr} />
              <Text style={styles.reportBody}>Timestamp <Text style={styles.hl}>{f.timestamp}</Text>. {f.clueText ?? 'Subject identified at the scene.'} Recommend cross-referencing with registered vehicles.</Text>
              <Text style={styles.reportRedact}>Plate partially visible: XKJ-██ ████</Text>
            </View>
          </View>
        );
      })}

      <Modal visible={!!full} transparent animationType="fade" onRequestClose={() => setFull(null)} statusBarTranslucent>
        {full && <FootageViewer footage={full} onClose={() => setFull(null)} onCapture={() => full.clueId && promptCollect(full.clueId, full.clueText, `CCTV · ${full.location}`)} />}
      </Modal>
    </>
  );
}

/** Fullscreen surveillance review: pinch to zoom / drag to pan, capture the
 *  frame to evidence. (Play/pause arrives when footage is real video.) */
function FootageViewer({ footage, onClose, onCapture }: { footage: CctvFootage; onClose: () => void; onCapture: () => void }) {
  const src = getAsset(footage.file);
  const scale = useSharedValue(1), startScale = useSharedValue(1);
  const tx = useSharedValue(0), ty = useSharedValue(0), sx = useSharedValue(0), sy = useSharedValue(0);

  const pinch = Gesture.Pinch()
    .onBegin(() => { startScale.value = scale.value; })
    .onUpdate((e) => { scale.value = Math.min(4, Math.max(1, startScale.value * e.scale)); });
  const pan = Gesture.Pan()
    .onBegin(() => { sx.value = tx.value; sy.value = ty.value; })
    .onUpdate((e) => { if (scale.value > 1) { tx.value = sx.value + e.translationX; ty.value = sy.value + e.translationY; } });
  const doubleTap = Gesture.Tap().numberOfTaps(2).onEnd(() => {
    scale.value = withTiming(1); tx.value = withTiming(0); ty.value = withTiming(0);
  });
  const gesture = Gesture.Simultaneous(Gesture.Race(doubleTap, pan), pinch);
  const imgStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }] }));

  return (
    <View style={styles.viewer}>
      <Pressable style={styles.viewerClose} onPress={onClose} hitSlop={12}><FontAwesome5 name="times" size={20} color="#fff" /></Pressable>

      <GestureDetector gesture={gesture}>
        <View style={styles.viewerImgWrap}>
          {src ? <Animated.Image source={src} style={[styles.viewerImg, imgStyle]} resizeMode="contain" /> : <Text style={styles.noSignalText}>NO SIGNAL</Text>}
          <View style={styles.scan} pointerEvents="none" />
          <View style={[styles.rec, { top: 16 }]}><View style={styles.recDot} /><Text style={styles.recText}>REC</Text></View>
          <Text style={[styles.ts, { top: 16 }]}>{footage.timestamp}</Text>
          <Text style={styles.camFull}>CAM 04 · {footage.location.toUpperCase()}</Text>
        </View>
      </GestureDetector>

      {/* faux transport (single recovered frame — no motion) */}
      <View style={styles.transport}>
        <View style={styles.disabledBtn}><FontAwesome5 name="play" size={16} color="#555" /></View>
        <View style={styles.scrubTrack}><View style={styles.scrubFill} /><View style={styles.scrubHead} /></View>
        <Text style={styles.frameLabel}>STILL FRAME</Text>
      </View>

      <View style={styles.controls}>
        <Text style={styles.zoomHint}>pinch to zoom · double-tap to reset</Text>
        <Pressable onPress={onCapture} style={({ pressed }) => [styles.capture, pressed && { opacity: 0.85 }]}>
          <FontAwesome5 name="folder-plus" size={14} color="#0A0A0F" />
          <Text style={styles.captureText}>CAPTURE FRAME → EVIDENCE</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.textMuted, fontFamily: fonts.mono, textAlign: 'center', marginTop: spacing.xxl },
  block: { gap: spacing.md },
  monitor: { aspectRatio: 16 / 9, backgroundColor: '#0c0c0c', borderRadius: 4, overflow: 'hidden', justifyContent: 'center' },
  noSignal: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' },
  noSignalText: { color: '#444', fontFamily: fonts.monoBold, letterSpacing: 2 },
  scan: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.12)' },
  rec: { position: 'absolute', top: 8, left: 10, flexDirection: 'row', alignItems: 'center', gap: 5, zIndex: 3 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.stampRed },
  recText: { color: colors.stampRed, fontFamily: fonts.monoBold, fontSize: 12, letterSpacing: 1 },
  ts: { position: 'absolute', top: 8, right: 10, color: '#7CFC8A', fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1, zIndex: 3 },
  cam: { position: 'absolute', bottom: 10, left: 10, color: 'rgba(255,255,255,0.85)', fontFamily: fonts.monoBold, fontSize: 11, letterSpacing: 1 },
  camFull: { position: 'absolute', bottom: 16, left: 16, color: 'rgba(255,255,255,0.85)', fontFamily: fonts.monoBold, fontSize: 12, letterSpacing: 1 },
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

  // fullscreen viewer
  viewer: { flex: 1, backgroundColor: '#000', justifyContent: 'center' },
  viewerClose: { position: 'absolute', top: 44, right: 20, zIndex: 5, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(40,40,45,0.7)', alignItems: 'center', justifyContent: 'center' },
  viewerImgWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  viewerImg: { width: '100%', height: '100%' },
  transport: { position: 'absolute', bottom: 120, left: spacing.lg, right: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  disabledBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(60,60,65,0.6)', alignItems: 'center', justifyContent: 'center' },
  scrubTrack: { flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, justifyContent: 'center' },
  scrubFill: { position: 'absolute', left: 0, width: '40%', height: 3, backgroundColor: colors.accent, borderRadius: 2 },
  scrubHead: { position: 'absolute', left: '40%', width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' },
  frameLabel: { color: 'rgba(255,255,255,0.6)', fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1 },
  controls: { position: 'absolute', bottom: 40, left: spacing.lg, right: spacing.lg, gap: spacing.md, alignItems: 'center' },
  zoomHint: { color: 'rgba(255,255,255,0.6)', fontFamily: fonts.mono, fontSize: 12 },
  capture: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: 6, paddingVertical: spacing.md, paddingHorizontal: spacing.xl },
  captureText: { color: '#0A0A0F', fontFamily: fonts.display, fontSize: 15, letterSpacing: 1 },
});
