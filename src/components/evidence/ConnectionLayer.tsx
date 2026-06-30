import { Canvas, Line, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';
import type { Connection } from '../../stores/evidenceStore';
import { CARD_H, CARD_W } from './ClueCard';

export type CardPositions = Record<string, { x: SharedValue<number>; y: SharedValue<number> }>;

interface Props {
  connections: Connection[];
  positions: CardPositions;
  isKey: (a: string, b: string) => boolean;
  pulse: SharedValue<number>;
}

/** Skia canvas drawn beneath the cards: a string per connection. Key links are
 *  red and pulse; ordinary links are thin and pale. */
export function ConnectionLayer({ connections, positions, isKey, pulse }: Props) {
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      {connections.map((c, i) => {
        const from = positions[c.from];
        const to = positions[c.to];
        if (!from || !to) return null;
        return (
          <ConnectionLine
            key={`${c.from}-${c.to}-${i}`}
            from={from}
            to={to}
            keyLink={isKey(c.from, c.to)}
            pulse={pulse}
          />
        );
      })}
    </Canvas>
  );
}

interface LineProps {
  from: { x: SharedValue<number>; y: SharedValue<number> };
  to: { x: SharedValue<number>; y: SharedValue<number> };
  keyLink: boolean;
  pulse: SharedValue<number>;
}

function ConnectionLine({ from, to, keyLink, pulse }: LineProps) {
  const p1 = useDerivedValue(() => vec(from.x.value + CARD_W / 2, from.y.value + CARD_H / 2));
  const p2 = useDerivedValue(() => vec(to.x.value + CARD_W / 2, to.y.value + CARD_H / 2));
  const width = useDerivedValue(() => (keyLink ? 2.5 + pulse.value * 3.5 : 2));

  return (
    <Line
      p1={p1}
      p2={p2}
      color={keyLink ? '#FF3B30' : '#9b3a2e'}
      style="stroke"
      strokeWidth={width}
      strokeCap="round"
    />
  );
}
