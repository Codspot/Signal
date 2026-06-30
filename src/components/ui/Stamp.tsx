import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, fonts } from '../../theme';

type Variant = 'red' | 'yellow' | 'blue' | 'green';

const COLOR: Record<Variant, string> = {
  red: colors.stampRed,
  yellow: colors.stampYellow,
  blue: colors.stampBlue,
  green: colors.success,
};

interface Props {
  label: string;
  variant?: Variant;
  size?: 'sm' | 'md';
  rotate?: number;
  style?: ViewStyle;
}

/** A rotated rubber-stamp tag (DAILY, IN PROGRESS, COLD CASE, CONFIRMED…). */
export function Stamp({ label, variant = 'red', size = 'md', rotate = -10, style }: Props) {
  const c = COLOR[variant];
  const small = size === 'sm';
  return (
    <View
      style={[
        styles.base,
        {
          borderColor: c,
          transform: [{ rotate: `${rotate}deg` }],
          paddingHorizontal: small ? 6 : 8,
          paddingVertical: small ? 1 : 2,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: c, fontSize: small ? 10 : 13 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'transparent',
  },
  text: {
    fontFamily: fonts.display,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
