import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { tryUnlock } from '../../../data/achievements';
import type { Photo } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { useGameStore } from '../../../stores/gameStore';
import { colors, fonts } from '../../../theme';
import { useClueCollector } from '../ClueCollector';

const LOUPE = 132;
const ZOOM = 2.3;
const LIFT = 78; // raise the glass above the fingertip so it isn't covered

interface Props {
  source: ImageSourcePropType | null;
  photo: Photo;
  onBack: () => void;
}

/** Forensic examiner: drag a magnifying glass across the photo to uncover the
 *  hidden details (hotspots). Each one found logs a clue + awards coins. */
export function ForensicPhoto({ source, photo, onBack }: Props) {
  const { collect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const hotspots = photo.hotspots ?? [];

  const [frame, setFrame] = useState({ w: 1, h: 1 });
  const frameRef = useRef({ w: 1, h: 1 });
  const fx = useSharedValue(0);
  const fy = useSharedValue(0);
  const show = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    frameRef.current = { w: width, h: height };
    setFrame({ w: width, h: height });
  };

  const checkHit = (px: number, py: number) => {
    const { w, h } = frameRef.current;
    const nx = px / w;
    const ny = py / h;
    for (const hs of hotspots) {
      if (found.includes(hs.id)) continue;
      const d = Math.hypot(nx - hs.x, ny - hs.y);
      if (d <= (hs.r ?? 0.11)) {
        if (hapticsEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
        collect(hs.id, hs.clueText ?? hs.label);
        tryUnlock('eagle_eye');
        return;
      }
    }
  };

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => { fx.value = e.x; fy.value = e.y; show.value = withTiming(1, { duration: 120 }); runOnJS(checkHit)(e.x, e.y); })
    .onUpdate((e) => { fx.value = e.x; fy.value = e.y; runOnJS(checkHit)(e.x, e.y); })
    .onFinalize(() => { show.value = withTiming(0, { duration: 160 }); });

  const loupeStyle = useAnimatedStyle(() => ({
    opacity: show.value,
    transform: [{ translateX: fx.value - LOUPE / 2 }, { translateY: fy.value - LOUPE / 2 - LIFT }],
  }));
  const innerStyle = useAnimatedStyle(() => ({
    width: frame.w * ZOOM,
    height: frame.h * ZOOM,
    transform: [{ translateX: -fx.value * ZOOM + LOUPE / 2 }, { translateY: -fy.value * ZOOM + LOUPE / 2 }],
  }));

  const foundCount = hotspots.filter((h) => found.includes(h.id)).length;
  const allFound = foundCount === hotspots.length;

  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        <Animated.Text onPress={onBack} style={styles.back}>
          <FontAwesome5 name="chevron-left" size={16} color="#fff" />  Photos
        </Animated.Text>
        <View style={styles.counter}>
          <FontAwesome5 name="search" size={11} color={allFound ? colors.success : colors.warning} />
          <Text style={[styles.counterText, { color: allFound ? colors.success : colors.warning }]}>
            {foundCount}/{hotspots.length} DETAILS
          </Text>
        </View>
      </View>

      <GestureDetector gesture={pan}>
        <View style={styles.frame} onLayout={onLayout}>
          {source ? <Image source={source} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <View style={[StyleSheet.absoluteFill, styles.ph]}><FontAwesome5 name="image" size={48} color="#444" /></View>}

          {/* markers for details already found */}
          {hotspots.map((h) => found.includes(h.id) && (
            <View key={h.id} pointerEvents="none" style={[styles.marker, { left: h.x * frame.w - 16, top: h.y * frame.h - 16 }]}>
              <View style={styles.markerRing} />
            </View>
          ))}

          {/* the magnifier */}
          <Animated.View pointerEvents="none" style={[styles.loupe, loupeStyle]}>
            <Animated.View style={innerStyle}>
              {source && <Image source={source} style={{ width: frame.w * ZOOM, height: frame.h * ZOOM }} resizeMode="cover" />}
            </Animated.View>
            <View style={styles.loupeGlare} pointerEvents="none" />
          </Animated.View>
        </View>
      </GestureDetector>

      <View style={styles.footer}>
        {allFound ? (
          <Text style={styles.done}>✓ Every hidden detail uncovered.</Text>
        ) : (
          <Text style={styles.hint}>
            <FontAwesome5 name="search-plus" size={12} color={colors.accent} />  Drag the magnifier across the photo to find what was missed.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12 },
  back: { color: '#fff', fontSize: 16 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  counterText: { fontFamily: fonts.monoBold, fontSize: 11, letterSpacing: 1 },
  frame: { flex: 1, overflow: 'hidden', backgroundColor: '#111' },
  ph: { alignItems: 'center', justifyContent: 'center' },
  marker: { position: 'absolute', width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  markerRing: { width: 32, height: 32, borderRadius: 16, borderWidth: 2.5, borderColor: colors.success, backgroundColor: 'rgba(61,214,140,0.15)' },
  loupe: { position: 'absolute', width: LOUPE, height: LOUPE, borderRadius: LOUPE / 2, overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,0.85)', backgroundColor: '#000', shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 10, elevation: 10 },
  loupeGlare: { position: 'absolute', top: 8, left: 14, width: 30, height: 14, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.18)', transform: [{ rotate: '-20deg' }] },
  footer: { paddingHorizontal: 16, paddingVertical: 14 },
  hint: { color: 'rgba(255,255,255,0.75)', fontFamily: fonts.mono, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  done: { color: colors.success, fontFamily: fonts.monoBold, fontSize: 13, textAlign: 'center' },
});
