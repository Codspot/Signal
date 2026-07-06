import { FontAwesome5 } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRewardStore } from '../../stores/rewardStore';
import { colors, fonts, spacing } from '../../theme';

/**
 * Root-mounted celebratory feedback. Coin/XP rewards float up and fade; unlocks
 * and achievements punch in with a stamp. Non-interactive.
 */
export function RewardOverlay() {
  const insets = useSafeAreaInsets();
  const current = useRewardStore((s) => s.current);
  const clear = useRewardStore((s) => s.clear);

  const y = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    if (!current) return;
    const float = current.kind === 'coins' || current.kind === 'xp';
    opacity.value = 0; scale.value = 0.8; y.value = 0;
    opacity.value = withSequence(withTiming(1, { duration: 160 }), withTiming(1, { duration: 700 }), withTiming(0, { duration: 320 }, (fin) => { if (fin) runOnJS(clear)(); }));
    scale.value = withSequence(withTiming(1.12, { duration: 180, easing: Easing.out(Easing.back(2)) }), withTiming(1, { duration: 140 }));
    if (float) y.value = withTiming(-64, { duration: 1180, easing: Easing.out(Easing.quad) });
  }, [current?.id]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: y.value }, { scale: scale.value }] }));

  if (!current) return null;

  const isCoins = current.kind === 'coins';
  const isXp = current.kind === 'xp';

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap, { paddingTop: insets.top + 90 }]}>
      <Animated.View style={[styles.chip, current.kind === 'unlock' && styles.unlock, current.kind === 'achievement' && styles.ach, style]}>
        {isCoins && <Text style={styles.coinText}>+{current.amount} 🪙</Text>}
        {isXp && <Text style={styles.xpText}>+{current.amount} XP</Text>}
        {current.kind === 'unlock' && (
          <View style={styles.stampRow}><FontAwesome5 name="unlock-alt" size={14} color="#0A0A0F" /><Text style={styles.unlockText}>{current.label ?? 'ACCESS GRANTED'}</Text></View>
        )}
        {current.kind === 'achievement' && (
          <View style={styles.stampRow}><FontAwesome5 name="medal" size={14} color={colors.accent} /><Text style={styles.achText}>{current.label ?? 'ACHIEVEMENT'}</Text></View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 999, backgroundColor: 'rgba(10,10,15,0.9)', borderWidth: 1, borderColor: colors.accent },
  coinText: { fontFamily: fonts.display, fontSize: 26, color: '#FFD56B', letterSpacing: 1 },
  xpText: { fontFamily: fonts.display, fontSize: 22, color: colors.accent, letterSpacing: 1 },
  unlock: { backgroundColor: colors.success, borderColor: colors.success },
  unlockText: { fontFamily: fonts.display, fontSize: 18, color: '#0A0A0F', letterSpacing: 2 },
  ach: { borderColor: colors.accent },
  achText: { fontFamily: fonts.display, fontSize: 18, color: colors.accent, letterSpacing: 2 },
  stampRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
