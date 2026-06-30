import { StyleSheet, Text, View } from 'react-native';
import type { DeviceKey } from '../../data/caseSchema';
import { DEVICE_META } from '../../data/deviceMeta';
import { colors, font, radius, spacing } from '../../theme';

interface Props {
  deviceKeys: DeviceKey[];
}

/** Row of small device badges (📱 🏦 📹) showing what's available in a case. */
export function DeviceChips({ deviceKeys }: Props) {
  return (
    <View style={styles.row}>
      {deviceKeys.map((k) => (
        <View key={k} style={styles.chip}>
          <Text style={styles.icon}>{DEVICE_META[k].icon}</Text>
          <Text style={styles.label}>{DEVICE_META[k].label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: { fontSize: font.sm },
  label: { color: colors.textMuted, fontSize: font.xs, fontWeight: font.weightMedium },
});
