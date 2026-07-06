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
  rotate: number;
  importance: Importance;
  /** tap the card → open its detail modal */
  onOpen: (id: string) => void;
  /** drag from the pin → start/finish stringing a connection */
  onStringStart: (id: string) => void;
  onStringEnd: (absX: number, absY: number) => void;
  /** this card is the active string source (highlight its pin) */
  sourceActive: boolean;
  /** canvas transform + the live finger endpoint (updated from the pin drag) */
  cx: SharedValue<number>;
  cy: SharedValue<number>;
  scale: SharedValue<number>;
  lineToX: SharedValue<number>;
  lineToY: SharedValue<number>;
}

/** A pinned evidence card on the corkboard. Tap it to inspect (modal); drag a
 *  string out of the red pin to connect it to another card; drag the card body
 *  to reposition it. */
export function ClueCard({ info, x, y, rotate, importance, onOpen, onStringStart, onStringEnd, sourceActive, cx, cy, scale, lineToX, lineToY }: Props) {
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const stamp = STAMP[importance];
  const photo = getAsset(info.image);

  // body: drag to move, tap to open
  const bodyPan = Gesture.Pan()
    .onBegin(() => { startX.value = x.value; startY.value = y.value; })
    .onUpdate((e) => { x.value = startX.value + e.translationX; y.value = startY.value + e.translationY; });
  const tap = Gesture.Tap().maxDistance(10).onEnd(() => runOnJS(onOpen)(info.id));
  const bodyGesture = Gesture.Race(bodyPan, tap);

  // pin: drag to draw a connection string toward another card
  const pinPan = Gesture.Pan()
    .onBegin(() => { runOnJS(onStringStart)(info.id); })
    .onUpdate((e) => {
      lineToX.value = (e.absoluteX - cx.value) / scale.value;
      lineToY.value = (e.absoluteY - cy.value) / scale.value;
    })
    .onEnd((e) => { runOnJS(onStringEnd)(e.absoluteX, e.absoluteY); });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${rotate}deg` }, { scale: sourceActive ? 1.05 : 1 }],
  }));

  return (
    <Animated.View style={[styles.wrap, style]}>
      {/* push pin = connection handle (bigger invisible hit area) */}
      <GestureDetector gesture={pinPan}>
        <View style={styles.pinHit} accessibilityLabel={`Connect ${info.label}`} accessibilityHint="Drag to another card to link them">

          <View style={[styles.pin, sourceActive && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
            <View style={styles.pinHi} />
          </View>
        </View>
      </GestureDetector>

      <GestureDetector gesture={bodyGesture}>
        {photo ? (
          /* ── Polaroid evidence photo ── */
          <View style={[styles.polaroid, sourceActive && styles.selected]}>
            <View style={styles.photoFrame}>
              <Image source={photo} style={styles.photo} resizeMode="cover" />
              <View style={styles.photoWash} pointerEvents="none" />
              <View style={[styles.stamp, styles.stampOnPhoto, { borderColor: stamp.color }]}>
                <Text style={[styles.stampText, { color: stamp.color }]}>{stamp.label}</Text>
              </View>
            </View>
            <View style={styles.chin}>
              <Text style={styles.scrawl} numberOfLines={2}>{info.label}</Text>
              <View style={styles.scrawlUnderline} />
            </View>
          </View>
        ) : (
          /* ── Typed paper note ── */
          <View style={[styles.card, sourceActive && styles.selected]}>
            <Text style={styles.icon}>{info.icon}</Text>
            <Text style={styles.label} numberOfLines={2}>{info.label}</Text>
            <Text style={styles.source} numberOfLines={1}>{info.source}</Text>
            <View style={[styles.stamp, { borderColor: stamp.color }]}>
              <Text style={[styles.stampText, { color: stamp.color }]}>{stamp.label}</Text>
            </View>
          </View>
        )}
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, width: CARD_W, alignItems: 'center' },
  pinHit: { width: 40, height: 30, alignItems: 'center', justifyContent: 'flex-start', zIndex: 3, marginBottom: -16 },
  pin: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#c2362f', borderWidth: 1, borderColor: '#7a1d1d' },
  pinHi: { position: 'absolute', top: 2, left: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' },
  selected: { borderColor: colors.accent, borderWidth: 2 },

  card: {
    width: CARD_W, minHeight: CARD_H, backgroundColor: '#ECE4CE', borderRadius: 2, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 22,
    borderWidth: 1, borderColor: '#cfc4a3',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 7, shadowOffset: { width: 1, height: 4 }, elevation: 6,
  },
  icon: { fontSize: 17 },
  label: { color: '#1a1308', fontFamily: fonts.monoBold, fontSize: 11, marginTop: 3, lineHeight: 14 },
  source: { color: '#8a7f60', fontFamily: fonts.mono, fontSize: 9, marginTop: 2 },

  polaroid: {
    width: CARD_W, backgroundColor: '#f7f3ea', borderRadius: 2, padding: 7, paddingBottom: 4,
    borderWidth: 1, borderColor: '#e6dcc6',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 8, shadowOffset: { width: 1, height: 5 }, elevation: 7,
  },
  photoFrame: { width: '100%', height: 104, backgroundColor: '#111', overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  photoWash: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20,18,14,0.22)' },
  chin: { paddingTop: 5, paddingBottom: 3, paddingHorizontal: 2, minHeight: 30 },
  scrawl: { color: '#23303a', fontFamily: fonts.mono, fontStyle: 'italic', fontSize: 10.5, lineHeight: 13, transform: [{ rotate: '-1.5deg' }] },
  scrawlUnderline: { height: 1.5, backgroundColor: 'rgba(255,107,53,0.55)', marginTop: 2, width: '70%', transform: [{ rotate: '-1deg' }] },

  stamp: { position: 'absolute', bottom: 5, right: 6, borderWidth: 1.5, borderRadius: 2, paddingHorizontal: 4, transform: [{ rotate: '-6deg' }] },
  stampOnPhoto: { bottom: 'auto', top: 5, right: 5, backgroundColor: 'rgba(10,8,6,0.35)' },
  stampText: { fontFamily: fonts.display, fontSize: 9, letterSpacing: 1 },
});
