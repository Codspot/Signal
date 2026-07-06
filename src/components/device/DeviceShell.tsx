import { FontAwesome5 } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { caseNumberOf, getCaseById } from '../../data/cases';
import { useCaseStore } from '../../stores/caseStore';
import { useEvidenceStore } from '../../stores/evidenceStore';
import { colors, fonts, radius, spacing } from '../../theme';
import { ClueCollectorProvider } from '../phone/ClueCollector';

interface Props {
  title: string;
  caseNo?: string;
  onBack: () => void;
  children: React.ReactNode;
}

/** Themed chrome for a non-phone device viewer (bank, CCTV) — noir header with a
 *  back arrow, Oswald title, and clue counter, plus the clue collector wired in. */
export function DeviceShell({ title, caseNo, onBack, children }: Props) {
  const insets = useSafeAreaInsets();
  const clueCount = useEvidenceStore((s) => s.collectedClueIds.length);
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const c = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const number = caseNo ?? (c ? `#${caseNumberOf(c)}` : '');

  return (
    <View style={styles.screen}>
      <ClueCollectorProvider>
        <View style={[styles.bar, { paddingTop: insets.top + spacing.xs }]}>
          <Pressable onPress={onBack} hitSlop={10} style={styles.back}>
            <FontAwesome5 name="arrow-left" size={16} color={colors.text} />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.caseNo}>CASE FILE {number}</Text>
            <Text style={styles.title}>{title.toUpperCase()}</Text>
          </View>
          <View style={styles.clueChip}>
            <FontAwesome5 name="search" size={10} color={colors.accent} />
            <Text style={styles.clueChipText}>{clueCount}</Text>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + spacing.xxl }]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </ClueCollectorProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: { width: 60 },
  caseNo: { fontFamily: fonts.mono, fontSize: 9, color: colors.textMuted, letterSpacing: 1.5 },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 2 },
  clueChip: {
    width: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  clueChipText: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.text },
  body: { padding: spacing.lg, gap: spacing.lg },
});
