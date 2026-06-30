import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getAsset } from '../../assets/registry';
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

/** A pinned, draggable evidence card on the corkboard. Image clues (photos,
 *  CCTV stills) pin as a real Polaroid with a handwritten annotation; text
 *  clues pin as a typed paper note. */
export function ClueCard({ info, x, y, selected, rotate, importance, onTap }: Props) {
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const stamp = STAMP[importance];
  const photo = getAsset(info.image);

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

        {photo ? (
          /* ── Polaroid evidence photo ── */
          <View style={[styles.polaroid, selected && styles.selected]}>
            <View style={styles.photoFrame}>
              <Image source={photo} style={styles.photo} resizeMode="cover" />
              {/* desaturating wash → high-contrast "evidence photo" read */}
              <View style={styles.photoWash} pointerEvents="none" />
              <View style={[styles.stamp, styles.stampOnPhoto, { borderColor: stamp.color }]}>
                <Text style={[styles.stampText, { color: stamp.color }]}>{stamp.label}</Text>
              </View>
            </View>
            {/* handwritten caption on the Polaroid chin */}
            <View style={styles.chin}>
              <Text style={styles.scrawl} numberOfLines={2}>{info.label}</Text>
              <View style={styles.scrawlUnderline} />
            </View>
          </View>
        ) : (
          /* ── Typed paper note ── */
          <View style={[styles.card, selected && styles.selected]}>
            <Text style={styles.icon}>{info.icon}</Text>
            <Text style={styles.label} numberOfLines={2}>{info.label}</Text>
            <Text style={styles.source} numberOfLines={1}>{info.source}</Text>
            <View style={[styles.stamp, { borderColor: stamp.color }]}>
              <Text style={[styles.stampText, { color: stamp.color }]}>{stamp.label}</Text>
            </View>
          </View>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, width: CARD_W, alignItems: 'center' },
  pin: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#c2362f', borderWidth: 1, borderColor: '#7a1d1d', zIndex: 2, marginBottom: -7 },
  pinHi: { position: 'absolute', top: 2, left: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.6)' },
  selected: { borderColor: colors.accent, borderWidth: 2 },

  // Typed paper note
  card: {
    width: CARD_W, minHeight: CARD_H, backgroundColor: '#ECE4CE', borderRadius: 2, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 22,
    borderWidth: 1, borderColor: '#cfc4a3',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 7, shadowOffset: { width: 1, height: 4 }, elevation: 6,
  },
  icon: { fontSize: 17 },
  label: { color: '#1a1308', fontFamily: fonts.monoBold, fontSize: 11, marginTop: 3, lineHeight: 14 },
  source: { color: '#8a7f60', fontFamily: fonts.mono, fontSize: 9, marginTop: 2 },

  // Polaroid evidence photo
  polaroid: {
    width: CARD_W, backgroundColor: '#f7f3ea', borderRadius: 2, padding: 7, paddingBottom: 4,
    borderWidth: 1, borderColor: '#e6dcc6',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 8, shadowOffset: { width: 1, height: 5 }, elevation: 7,
  },
  photoFrame: { width: '100%', height: 104, backgroundColor: '#111', overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  photoWash: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20,18,14,0.22)' },
  chin: { paddingTop: 5, paddingBottom: 3, paddingHorizontal: 2, minHeight: 30 },
  // closest to handwriting with the loaded fonts; a script font (e.g. Caveat)
  // would complete the look — see note to the user.
  scrawl: { color: '#23303a', fontFamily: fonts.mono, fontStyle: 'italic', fontSize: 10.5, lineHeight: 13, transform: [{ rotate: '-1.5deg' }] },
  scrawlUnderline: { height: 1.5, backgroundColor: 'rgba(255,107,53,0.55)', marginTop: 2, width: '70%', transform: [{ rotate: '-1deg' }] },

  // Stamps
  stamp: { position: 'absolute', bottom: 5, right: 6, borderWidth: 1.5, borderRadius: 2, paddingHorizontal: 4, transform: [{ rotate: '-6deg' }] },
  stampOnPhoto: { bottom: 'auto', top: 5, right: 5, backgroundColor: 'rgba(10,8,6,0.35)' },
  stampText: { fontFamily: fonts.display, fontSize: 9, letterSpacing: 1 },
});
