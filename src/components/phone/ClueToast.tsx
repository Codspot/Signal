import { FontAwesome5 } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { colors, fonts, spacing } from '../../theme';

interface Props {
  visible: boolean;
  text: string;
  coins?: number;
}

/**
 * "Evidence logged" — a physical evidence card that SLAMS in with a red stamp,
 * not a flat snackbar. Reads as a detective action landing.
 */
export function ClueToast({ visible, text, coins }: Props) {
  const p = useSharedValue(0);
  const stamp = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      p.value = withSequence(
        withTiming(1, { duration: 150, easing: Easing.out(Easing.back(1.7)) }),
      );
      // stamp punches down slightly after the card lands
      stamp.value = 0;
      stamp.value = withSequence(withTiming(0, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 220 }));
    } else {
      p.value = withTiming(0, { duration: 220 });
    }
  }, [visible, p, stamp]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateY: (1 - p.value) * -30 }, { scale: 0.9 + p.value * 0.1 }],
  }));
  const stampStyle = useAnimatedStyle(() => ({
    opacity: stamp.value,
    transform: [{ rotate: '-11deg' }, { scale: 1.6 - stamp.value * 0.6 }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, cardStyle]}>
      <View style={styles.card}>
        <View style={styles.clip} />
        <View style={styles.head}>
          <FontAwesome5 name="fingerprint" size={12} color="#6b6453" />
          <Text style={styles.headText}>EVIDENCE · CASE FILE</Text>
        </View>
        <Text style={styles.detail} numberOfLines={2}>{text || 'Logged to the board.'}</Text>
        {!!coins && (
          <View style={styles.coinBadge}>
            <Text style={styles.coinText}>+{coins}</Text><Text style={styles.coinIcon}>🪙</Text>
          </View>
        )}
        <Animated.View style={[styles.stamp, stampStyle]}>
          <Text style={styles.stampText}>LOGGED</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const PAPER = '#ECE4CE';
const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: spacing.md, left: spacing.md, right: spacing.md, zIndex: 50, alignItems: 'center' },
  card: {
    width: '100%', backgroundColor: PAPER, borderRadius: 4, paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 12,
    borderWidth: 1, borderColor: '#cabfa0', overflow: 'hidden',
  },
  clip: { position: 'absolute', top: -6, left: 22, width: 10, height: 26, borderRadius: 5, borderWidth: 2.5, borderColor: '#9a9a9a', transform: [{ rotate: '10deg' }] },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  headText: { fontFamily: fonts.monoBold, fontSize: 9, color: '#6b6453', letterSpacing: 2 },
  detail: { fontFamily: fonts.mono, fontSize: 13, color: '#1a1308', lineHeight: 18, paddingRight: 70 },
  coinBadge: { position: 'absolute', bottom: spacing.md, right: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: 'rgba(10,10,15,0.9)', borderRadius: 999, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  coinText: { color: '#FFD56B', fontFamily: fonts.monoBold, fontSize: 12 },
  coinIcon: { fontSize: 11 },
  stamp: { position: 'absolute', top: 10, right: 12, borderWidth: 2.5, borderColor: colors.stampRed, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 1 },
  stampText: { fontFamily: fonts.display, fontSize: 15, color: colors.stampRed, letterSpacing: 2 },
});
