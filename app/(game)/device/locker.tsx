import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { tap } from '../../../src/services/feedback';
import { DeviceShell } from '../../../src/components/device/DeviceShell';
import { DocumentGrid } from '../../../src/components/device/DocumentGrid';
import type { LockerDevice } from '../../../src/data/caseSchema';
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
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const unlockDevice = useCaseStore((s) => s.unlockDevice);
  const alreadyOpen = useCaseStore((s) => (activeCaseId ? !!s.unlocked[activeCaseId]?.locker : false));
  const [pinOk, setPinOk] = useState(alreadyOpen);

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
      <DocumentGrid items={locker.items} />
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
