import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, font, radius, spacing } from '../../theme';

interface Props {
  visible: boolean;
  text: string;
  coins?: number;
}

/** Slide-down "clue added" toast that lives inside the phone frame. */
export function ClueToast({ visible, text, coins }: Props) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = visible
      ? withSpring(1, { damping: 16, stiffness: 180 })
      : withTiming(0, { duration: 220 });
  }, [visible, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * -40 }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, style]}>
      <View style={styles.toast}>
        <Text style={styles.icon}>🔍</Text>
        <View style={styles.body}>
          <Text style={styles.title}>Clue added to evidence board</Text>
          {!!text && (
            <Text style={styles.detail} numberOfLines={2}>
              {text}
            </Text>
          )}
        </View>
        {!!coins && (
          <View style={styles.coinBadge}>
            <Text style={styles.coinText}>+{coins}</Text>
            <Text style={styles.coinIcon}>🪙</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    zIndex: 50,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  icon: { fontSize: 20 },
  body: { flex: 1 },
  title: { color: '#0A0A0F', fontSize: font.sm, fontWeight: font.weightBold },
  detail: { color: '#1A1208', fontSize: font.xs, marginTop: 1 },
  coinBadge: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: 'rgba(10,10,15,0.85)', borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  coinText: { color: '#FFD56B', fontSize: font.sm, fontWeight: font.weightBold },
  coinIcon: { fontSize: 13 },
});
