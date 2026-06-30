import { StyleSheet, Text, View } from 'react-native';
import { colors, font } from '../../theme';

interface Props {
  level: number; // 1–5
  size?: number;
}

/** Renders ★★★☆☆ style difficulty out of 5. */
export function DifficultyStars({ level, size = font.sm }: Props) {
  const clamped = Math.max(0, Math.min(5, level));
  return (
    <View style={styles.row}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Text
          key={i}
          style={[styles.star, { fontSize: size, color: i < clamped ? colors.accent : colors.textFaint }]}
        >
          {i < clamped ? '★' : '☆'}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  star: { letterSpacing: 1 },
});
