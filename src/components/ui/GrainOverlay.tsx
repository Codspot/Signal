import { Canvas, Group, RadialGradient, Rect, Turbulence, vec } from '@shopify/react-native-skia';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useGameStore } from '../../stores/gameStore';

/**
 * Global noir atmosphere layer: a subtle film-grain texture plus a vignette that
 * darkens the screen edges. Purely cosmetic and non-interactive — wrapped in a
 * `pointerEvents="none"` View because Skia's <Canvas> doesn't reliably pass
 * touches through on its own, which would otherwise swallow every tap.
 */
export function GrainOverlay() {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useGameStore((s) => s.reduceMotion);
  const r = Math.max(width, height) * 0.78;
  if (reduceMotion) return null; // skip the full-screen Skia layer on low-end / a11y
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        {/* vignette */}
        <Rect x={0} y={0} width={width} height={height}>
          <RadialGradient
            c={vec(width / 2, height * 0.46)}
            r={r}
            colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.5)']}
            positions={[0, 0.62, 1]}
          />
        </Rect>
        {/* film grain */}
        <Group opacity={0.045}>
          <Rect x={0} y={0} width={width} height={height}>
            <Turbulence freqX={0.85} freqY={0.85} octaves={4} seed={7} />
          </Rect>
        </Group>
      </Canvas>
    </View>
  );
}
