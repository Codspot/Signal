import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { tap } from '../../services/feedback';
import { useGameStore } from '../../stores/gameStore';
import { useRewardStore } from '../../stores/rewardStore';
import { fonts, spacing } from '../../theme';

interface Props {
  expected: string;
  hint?: string;
  ownerName: string;
  wallpaper: ImageSourcePropType | null;
  memory?: string;
  onUnlocked: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

/** iOS-style passcode lock. The detective must crack the code to get in — a
 *  fair, hinted gate (the answer is derivable from on-screen information). */
export function PasscodeScreen({ expected, hint, ownerName, wallpaper, memory, onUnlocked }: Props) {
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const [entry, setEntry] = useState('');
  const [wrong, setWrong] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const shake = useSharedValue(0);

  const len = expected.length;

  const press = (k: string) => {
    tap();
    if (k === 'del') { setEntry((e) => e.slice(0, -1)); setWrong(false); return; }
    if (!k || entry.length >= len) return;
    const next = entry + k;
    setWrong(false);
    if (next.length < len) { setEntry(next); return; }

    // full-length attempt
    if (next === expected) {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      useRewardStore.getState().show({ kind: 'unlock', label: 'PHONE UNLOCKED' });
      setEntry(next);
      setTimeout(onUnlocked, 140);
    } else {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setWrong(true);
      shake.value = withSequence(
        withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }),
        withTiming(-7, { duration: 50 }), withTiming(7, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      );
      setTimeout(() => setEntry(''), 320);
    }
  };

  const dotsStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  return (
    <View style={styles.fill}>
      {wallpaper ? <Image source={wallpaper} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={28} /> : <View style={[StyleSheet.absoluteFill, styles.fallback]} />}
      <View style={styles.scrim} />

      <View style={styles.top}>
        <FontAwesome5 name="lock" size={22} color="#fff" />
        <Text style={styles.title}>Enter Passcode</Text>
        <Text style={styles.sub}>{ownerName}'s phone is locked</Text>
        {memory && (
          <View style={styles.memory}>
            <FontAwesome5 name="image" size={9} color="rgba(255,255,255,0.8)" />
            <Text style={styles.memoryText}>{memory}</Text>
          </View>
        )}

        <Animated.View style={[styles.dots, dotsStyle]}>
          {Array.from({ length: len }).map((_, i) => (
            <View key={i} style={[styles.dot, i < entry.length && styles.dotFilled, wrong && styles.dotWrong]} />
          ))}
        </Animated.View>
        {wrong && <Text style={styles.wrongText}>Wrong passcode. Try again.</Text>}
      </View>

      <View style={styles.pad}>
        {KEYS.map((k, i) => (
          <View key={i} style={styles.keyCell}>
            {k === '' ? <View /> : k === 'del' ? (
              <Pressable style={styles.key} onPress={() => press('del')} disabled={!entry.length} accessibilityRole="button" accessibilityLabel="Delete">
                <FontAwesome5 name="backspace" size={20} color={entry.length ? '#fff' : 'rgba(255,255,255,0.3)'} />
              </Pressable>
            ) : (
              <Pressable style={styles.keyCircle} onPress={() => press(k)} accessibilityRole="button" accessibilityLabel={`Digit ${k}`}>
                <Text style={styles.keyNum}>{k}</Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>

      <Pressable onPress={() => setShowHint((v) => !v)} style={styles.hintBtn}>
        <FontAwesome5 name="lightbulb" size={12} color="rgba(255,255,255,0.7)" />
        <Text style={styles.hintBtnText}>{showHint ? (hint ?? 'No hint available') : 'Need a hint?'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject, alignItems: 'center' },
  fallback: { backgroundColor: '#0E0E18' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,5,12,0.62)' },
  top: { alignItems: 'center', marginTop: 84, gap: spacing.sm },
  title: { color: '#fff', fontSize: 19, fontWeight: '600' },
  sub: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontFamily: fonts.mono },
  memory: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: 999 },
  memoryText: { color: 'rgba(255,255,255,0.92)', fontSize: 12, fontStyle: 'italic' },
  dots: { flexDirection: 'row', gap: 22, marginTop: spacing.lg },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: '#fff' },
  dotFilled: { backgroundColor: '#fff' },
  dotWrong: { borderColor: '#FF453A' },
  wrongText: { color: '#FF453A', fontSize: 12, fontFamily: fonts.mono, marginTop: spacing.sm },
  pad: { width: 270, flexDirection: 'row', flexWrap: 'wrap', marginTop: 'auto', marginBottom: spacing.xl },
  keyCell: { width: '33.333%', alignItems: 'center', marginVertical: spacing.sm },
  keyCircle: { width: 74, height: 74, borderRadius: 37, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  keyNum: { color: '#fff', fontSize: 32, fontWeight: '400' },
  key: { width: 74, height: 74, alignItems: 'center', justifyContent: 'center' },
  hintBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.xxl, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  hintBtnText: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontFamily: fonts.mono, textAlign: 'center', maxWidth: 280 },
});
