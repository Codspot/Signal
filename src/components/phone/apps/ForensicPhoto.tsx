import { FontAwesome5 } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { tryUnlock } from '../../../data/achievements';
import type { Photo } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { colors, fonts, spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';

interface Props {
  source: ImageSourcePropType | null;
  photo: Photo;
  onBack: () => void;
}

const MAX_SCALE = 5;

/**
 * Real Photos-style viewer: the full image is shown (contain); pinch to zoom,
 * drag to pan only while zoomed (clamped to the image — no free canvas), and
 * double-tap to toggle zoom. Hold the photo to log it as evidence. The player
 * inspects details themselves; nothing is auto-detected.
 */
export function ForensicPhoto({ source, photo, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => (photo.clueId ? s.collectedClueIds.includes(photo.clueId) : false));

  useEffect(() => { if (found) tryUnlock('eagle_eye'); }, [found]);

  const w = useSharedValue(1), h = useSharedValue(1);
  const scale = useSharedValue(1), saved = useSharedValue(1);
  const tx = useSharedValue(0), ty = useSharedValue(0), stx = useSharedValue(0), sty = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => { w.value = e.nativeEvent.layout.width; h.value = e.nativeEvent.layout.height; };

  const clamp = (v: number, max: number) => {
    'worklet';
    return Math.min(max, Math.max(-max, v));
  };
  const clampAll = () => {
    'worklet';
    const maxX = (w.value * (scale.value - 1)) / 2;
    const maxY = (h.value * (scale.value - 1)) / 2;
    tx.value = clamp(tx.value, Math.max(0, maxX));
    ty.value = clamp(ty.value, Math.max(0, maxY));
  };

  const pinch = Gesture.Pinch()
    .onBegin(() => { saved.value = scale.value; })
    .onUpdate((e) => { scale.value = Math.min(MAX_SCALE, Math.max(1, saved.value * e.scale)); })
    .onEnd(() => {
      if (scale.value <= 1) { scale.value = withTiming(1); tx.value = withTiming(0); ty.value = withTiming(0); }
      else clampAll();
    });

  const pan = Gesture.Pan()
    .onBegin(() => { stx.value = tx.value; sty.value = ty.value; })
    .onUpdate((e) => {
      if (scale.value <= 1) return;
      const maxX = (w.value * (scale.value - 1)) / 2;
      const maxY = (h.value * (scale.value - 1)) / 2;
      tx.value = clamp(stx.value + e.translationX, Math.max(0, maxX));
      ty.value = clamp(sty.value + e.translationY, Math.max(0, maxY));
    });

  const doubleTap = Gesture.Tap().numberOfTaps(2).onEnd(() => {
    if (scale.value > 1) { scale.value = withTiming(1); tx.value = withTiming(0); ty.value = withTiming(0); }
    else scale.value = withTiming(2.5);
  });

  const gesture = Gesture.Race(doubleTap, Gesture.Simultaneous(pan, pinch));
  const imgStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }] }));

  return (
    <View style={styles.screen}>
      <Pressable style={[styles.close, { top: insets.top + 8 }]} onPress={onBack} hitSlop={12} accessibilityLabel="Close photo">
        <FontAwesome5 name="chevron-left" size={18} color="#fff" />
        <Text style={styles.closeText}>Photos</Text>
      </Pressable>

      <View style={styles.stage} onLayout={onLayout}>
        <GestureDetector gesture={gesture}>
          <Animated.View style={styles.fill}>
            {source
              ? <Animated.Image source={source} style={[styles.img, imgStyle]} resizeMode="contain" />
              : <View style={styles.fill}><FontAwesome5 name="image" size={48} color="#444" /></View>}
          </Animated.View>
        </GestureDetector>
      </View>

      <View style={styles.footer}>
        <Text style={styles.hint}>Pinch to zoom · double-tap to reset · drag to look around</Text>
        {photo.clueId && (
          <Pressable
            onLongPress={() => promptCollect(photo.clueId!, photo.clueText, photo.clueText ?? 'Photo')}
            delayLongPress={300}
            style={[styles.logBtn, found && styles.logged]}
          >
            <FontAwesome5 name={found ? 'check' : 'folder-plus'} size={13} color="#0A0A0F" />
            <Text style={styles.logText}>{found ? 'LOGGED TO EVIDENCE' : 'HOLD TO LOG AS EVIDENCE'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  close: { position: 'absolute', left: spacing.md, zIndex: 5, flexDirection: 'row', alignItems: 'center', gap: 4 },
  closeText: { color: '#fff', fontSize: 16 },
  stage: { flex: 1, overflow: 'hidden' },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  img: { width: '100%', height: '100%' },
  footer: { position: 'absolute', bottom: 36, left: 0, right: 0, alignItems: 'center', gap: spacing.md },
  hint: { color: 'rgba(255,255,255,0.65)', fontFamily: fonts.mono, fontSize: 12, textAlign: 'center', paddingHorizontal: spacing.lg },
  logBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  logged: { backgroundColor: colors.success },
  logText: { color: '#0A0A0F', fontFamily: fonts.display, fontSize: 13, letterSpacing: 1 },
});
