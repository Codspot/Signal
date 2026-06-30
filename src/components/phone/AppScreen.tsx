import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, font, spacing } from '../../theme';

interface Props {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
  /** message shown when an app has no data */
  emptyHint?: string;
  isEmpty?: boolean;
}

/** Standard chrome for an app opened inside the fake phone: a title bar with a
 *  back-to-home affordance and a scrollable body. */
export function AppScreen({ title, onBack, children, emptyHint, isEmpty }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={10} style={styles.back}>
          <Text style={styles.backText}>‹ Home</Text>
        </Pressable>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.back} />
      </View>
      {isEmpty ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{emptyHint ?? 'Nothing here.'}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  back: { width: 70 },
  backText: { color: colors.accent, fontSize: font.md },
  title: { color: colors.text, fontSize: font.md, fontWeight: font.weightSemibold },
  body: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxl },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyText: { color: colors.textFaint, fontSize: font.sm, textAlign: 'center' },
});
