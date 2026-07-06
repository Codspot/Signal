import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { tap } from '../../../src/services/feedback';
import { getAsset } from '../../../src/assets/registry';
import { DeviceShell } from '../../../src/components/device/DeviceShell';
import { useClueCollector } from '../../../src/components/phone/ClueCollector';
import type { LockerDevice, LockerItem } from '../../../src/data/caseSchema';
import { getCaseById } from '../../../src/data/cases';
import { useCaseStore } from '../../../src/stores/caseStore';
import { useGameStore } from '../../../src/stores/gameStore';
import { useRewardStore } from '../../../src/stores/rewardStore';
import { colors, fonts, spacing } from '../../../src/theme';

export default function LockerScreen() {
  const router = useRouter();
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const c = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const locker = c?.devices.locker;
  const ownerName = c?.characters.victim.name?.split(' ')[0] ?? 'the victim';
  return (
    <DeviceShell title="The Locker" onBack={() => router.back()}>
      {locker ? <LockerBody locker={locker} owner={ownerName} /> : <Text style={styles.note}>No locker for this case.</Text>}
    </DeviceShell>
  );
}

function LockerBody({ locker, owner }: { locker: LockerDevice; owner: string }) {
  const { promptCollect } = useClueCollector();
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const unlockDevice = useCaseStore((s) => s.unlockDevice);
  const alreadyOpen = useCaseStore((s) => (activeCaseId ? !!s.unlocked[activeCaseId]?.locker : false));
  const [pinOk, setPinOk] = useState(alreadyOpen);
  const [open, setOpen] = useState<LockerItem | null>(null);

  const unlocked = !locker.locked || !locker.pin || pinOk || alreadyOpen;

  if (!unlocked) {
    return <LockedLocker locker={locker} owner={owner} onUnlock={() => {
      setPinOk(true);
      useRewardStore.getState().show({ kind: 'unlock', label: 'LOCKER OPEN' });
      if (activeCaseId) unlockDevice(activeCaseId, 'locker');
    }} />;
  }

  return (
    <>
      <Text style={styles.intro}>What {owner} kept close. Hold a document to log it as evidence.</Text>
      <View style={styles.grid}>
        {locker.items.map((it, i) => {
          const src = getAsset(it.image);
          return (
            <Pressable key={i} style={styles.item} onPress={() => setOpen(it)} onLongPress={() => it.clueId && promptCollect(it.clueId, it.clueText, it.name)} delayLongPress={300}>
              <View style={styles.bagTop}><FontAwesome5 name="file-alt" size={10} color="#8a7f60" /><Text style={styles.bagTag}>{it.tag ?? 'DOCUMENT'}</Text></View>
              <View style={styles.itemPhoto}>
                {src ? <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <FontAwesome5 name="scroll" size={26} color="#8a7f60" />}
              </View>
              <Text style={styles.itemName} numberOfLines={1}>{it.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setOpen(null)}>
          <Pressable style={styles.card} onPress={() => {}}>
            {open && (
              <>
                <Text style={styles.cardTag}>{open.tag ?? 'DOCUMENT'}</Text>
                {getAsset(open.image) && <Image source={getAsset(open.image)!} style={styles.cardImg} resizeMode="cover" />}
                <Text style={styles.cardName}>{open.name}</Text>
                <Text style={styles.cardDesc}>{open.description}</Text>
                {open.clueId && (
                  <Pressable onLongPress={() => promptCollect(open.clueId!, open.clueText, open.name)} delayLongPress={300} style={styles.logBtn}>
                    <FontAwesome5 name="folder-plus" size={13} color="#0A0A0F" />
                    <Text style={styles.logText}>HOLD TO LOG AS EVIDENCE</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => setOpen(null)} style={styles.closeBtn}><Text style={styles.closeText}>CLOSE</Text></Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function LockedLocker({ locker, owner, onUnlock }: { locker: LockerDevice; owner: string; onUnlock: () => void }) {
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const [entry, setEntry] = useState('');
  const [wrong, setWrong] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const shake = useSharedValue(0);
  const pin = locker.pin ?? '';
  const len = pin.length || 4;

  const press = (k: string) => {
    tap();
    if (k === 'del') { setEntry((e) => e.slice(0, -1)); setWrong(false); return; }
    if (entry.length >= len) return;
    const next = entry + k;
    setWrong(false);
    if (next.length < len) { setEntry(next); return; }
    if (next === pin) {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setEntry(next); setTimeout(onUnlock, 140);
    } else {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setWrong(true);
      shake.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-7, { duration: 50 }), withTiming(7, { duration: 50 }), withTiming(0, { duration: 50 }));
      setTimeout(() => setEntry(''), 320);
    }
  };
  const dotsStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  return (
    <View style={styles.lockWrap}>
      <View style={styles.lockIcon}><FontAwesome5 name="lock" size={30} color={colors.textMuted} /></View>
      <Text style={styles.lockTitle}>{owner.toUpperCase()}'S LOCKER</Text>
      <Text style={styles.lockSub}>A combination keeps it shut.</Text>
      <Animated.View style={[styles.dots, dotsStyle]}>
        {Array.from({ length: len }).map((_, i) => (
          <View key={i} style={[styles.dot, i < entry.length && styles.dotOn, wrong && styles.dotWrong]} />
        ))}
      </Animated.View>
      {wrong && <Text style={styles.wrongText}>Wrong combination.</Text>}
      <View style={styles.pad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => (
          <View key={i} style={styles.keyCell}>
            {k === '' ? <View /> : k === 'del' ? (
              <Pressable style={styles.key} onPress={() => press('del')} accessibilityLabel="Delete"><FontAwesome5 name="backspace" size={18} color={colors.textMuted} /></Pressable>
            ) : (
              <Pressable style={styles.keyCircle} onPress={() => press(k)} accessibilityLabel={`Digit ${k}`}><Text style={styles.keyNum}>{k}</Text></Pressable>
            )}
          </View>
        ))}
      </View>
      <Pressable onPress={() => setShowHint((v) => !v)} style={styles.hintBtn}>
        <FontAwesome5 name="lightbulb" size={12} color={colors.textMuted} />
        <Text style={styles.hintBtnText}>{showHint ? (locker.pinHint ?? 'Find the combination.') : 'Need a hint?'}</Text>
      </Pressable>
    </View>
  );
}

const PAPER = '#ECE4CE';
const styles = StyleSheet.create({
  note: { color: colors.textMuted, fontFamily: fonts.mono, textAlign: 'center', marginTop: spacing.xxl },
  intro: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 12, marginBottom: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  item: { width: '47%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.sm, gap: spacing.sm },
  bagTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bagTag: { fontFamily: fonts.monoBold, fontSize: 9, color: colors.textMuted, letterSpacing: 1 },
  itemPhoto: { width: '100%', aspectRatio: 1, backgroundColor: '#141414', borderRadius: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  itemName: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.text },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { width: '100%', maxWidth: 360, backgroundColor: PAPER, borderRadius: 6, padding: spacing.lg, gap: spacing.sm },
  cardTag: { fontFamily: fonts.monoBold, fontSize: 10, color: '#6b6453', letterSpacing: 2 },
  cardImg: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#111', borderRadius: 3 },
  cardName: { fontFamily: fonts.display, fontSize: 22, color: '#1a1308', letterSpacing: 0.5 },
  cardDesc: { fontFamily: fonts.mono, fontSize: 13, color: '#1a1308', lineHeight: 19 },
  logBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: 6, paddingVertical: spacing.md, marginTop: spacing.xs },
  logText: { color: '#0A0A0F', fontFamily: fonts.display, fontSize: 13, letterSpacing: 1 },
  closeBtn: { alignSelf: 'flex-end', paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  closeText: { fontFamily: fonts.display, fontSize: 14, color: '#1a1308', letterSpacing: 1 },

  // lock gate
  lockWrap: { alignItems: 'center', paddingTop: spacing.lg },
  lockIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  lockTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 2, marginTop: spacing.md },
  lockSub: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  dots: { flexDirection: 'row', gap: 18, marginTop: spacing.xl },
  dot: { width: 13, height: 13, borderRadius: 7, borderWidth: 1.5, borderColor: colors.textMuted },
  dotOn: { backgroundColor: colors.text, borderColor: colors.text },
  dotWrong: { borderColor: colors.stampRed },
  wrongText: { color: colors.stampRed, fontFamily: fonts.mono, fontSize: 12, marginTop: spacing.sm },
  pad: { width: 260, flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.lg },
  keyCell: { width: '33.333%', alignItems: 'center', marginVertical: spacing.sm },
  keyCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  keyNum: { color: colors.text, fontFamily: fonts.display, fontSize: 26 },
  key: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  hintBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm, paddingVertical: spacing.sm },
  hintBtnText: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 13, textAlign: 'center', maxWidth: 280 },
});
