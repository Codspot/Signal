import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../../theme';

interface Props {
  label: string;
  value: string | number;
}

/** Compact stat block used in the detective profile header. */
export function StatPill({ label, value }: Props) {
  return (
    <View style={styles.pill}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  value: {
    color: colors.text,
    fontSize: font.xl,
    fontWeight: font.weightBold,
  },
  label: {
    color: colors.textMuted,
    fontSize: font.xs,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
