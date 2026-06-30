import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useEvidenceStore } from '../../stores/evidenceStore';
import { colors, fonts, radius } from '../../theme';
import { useClueCollector } from './ClueCollector';

interface Props {
  clueId?: string;
  clueText?: string;
  /** short label shown in the long-press popup */
  label?: string;
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
}

/** Wraps a row of content. Long-press a clue to get the "Add to Evidence" popup. */
export function ClueItem({ clueId, clueText, label, children, style }: Props) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => (clueId ? s.collectedClueIds.includes(clueId) : false));

  if (!clueId) return <View style={style}>{children}</View>;

  return (
    <Pressable
      onLongPress={() => promptCollect(clueId, clueText, label ?? clueText ?? 'Evidence')}
      delayLongPress={300}
      style={({ pressed }) => [styles.base, found && styles.found, pressed && styles.pressed, style]}
    >
      <View style={styles.content}>{children}</View>
      {found && <View style={styles.badge}><Text style={styles.badgeText}>✓</Text></View>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent' },
  found: { borderColor: colors.accentDim, backgroundColor: colors.accentSoft },
  pressed: { opacity: 0.7 },
  content: { flex: 1 },
  badge: { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#0A0A0F', fontSize: 11, fontFamily: fonts.monoBold },
});
