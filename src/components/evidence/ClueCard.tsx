import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { StyleSheet, Text, View } from 'react-native';
import type { ClueInfo } from '../../data/clues';
import { colors, fonts } from '../../theme';

export const CARD_W = 158;
export const CARD_H = 96;

export type Importance = 'crucial' | 'relevant' | 'logged';
const STAMP: Record<Importance, { label: string; color: string }> = {
  crucial: { label: 'CRUCIAL', color: colors.stampRed },
  relevant: { label: 'RELEVANT', color: colors.stampYellow },
  logged: { label: 'LOGGED', color: colors.stampBlue },
};

interface Props {
  info: ClueInfo;
  x: SharedValue<number>;
  y: SharedValue<number>;
  selected: boolean;
  rotate: number;
  importance: Importance;
  onTap: (id: string) => void;
}

/** A pinned, draggable evidence card on the corkboard. */
export function ClueCard({ info, x, y, selected, rotate, importance, onTap }: Props) {
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const stamp = STAMP[importance];

  const pan = Gesture.Pan()
    .onBegin(() => { startX.value = x.value; startY.value = y.value; })
    .onUpdate((e) => { x.value = startX.value + e.translationX; y.value = startY.value + e.translationY; });
  const tap = Gesture.Tap().maxDistance(10).onEnd(() => runOnJS(onTap)(info.id));
  const gesture = Gesture.Race(pan, tap);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${rotate}deg` }, { scale: selected ? 1.05 : 1 }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.wrap, style]}>
        {/* push pin */}
        <View style={[styles.pin, selected && { backgroundColor: colors.accent }]}>
          <View style={styles.pinHi} />
        </View>
        <View style={[styles.card, selected && styles.selected]}>
          <Text style={styles.icon}>{info.icon}</Text>
          <Text style={styles.label} numberOfLines={2}>{info.label}</Text>
          <Text style={styles.source} numberOfLines={1}>{info.source}</Text>
          <View style={[styles.stamp, { borderColor: stamp.color }]}>
            <Text style={[styles.stampText, { color: stamp.color }]}>{stamp.label}</Text>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, width: CARD_W, alignItems: 'center' },
  pin: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#c2362f', borderWidth: 1, borderColor: '#7a1d1d', zIndex: 2, marginBottom: -7 },
  pinHi: { position: 'absolute', top: 2, left: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.6)' },
  card: {
    width: CARD_W, minHeight: CARD_H, backgroundColor: '#ECE4CE', borderRadius: 2, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 22,
    borderWidth: 1, borderColor: '#cfc4a3',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 7, shadowOffset: { width: 1, height: 4 }, elevation: 6,
  },
  selected: { borderColor: colors.accent, borderWidth: 2 },
  icon: { fontSize: 17 },
  label: { color: '#1a1308', fontFamily: fonts.monoBold, fontSize: 11, marginTop: 3, lineHeight: 14 },
  source: { color: '#8a7f60', fontFamily: fonts.mono, fontSize: 9, marginTop: 2 },
  stamp: { position: 'absolute', bottom: 5, right: 6, borderWidth: 1.5, borderRadius: 2, paddingHorizontal: 4, transform: [{ rotate: '-6deg' }] },
  stampText: { fontFamily: fonts.display, fontSize: 9, letterSpacing: 1 },
});
