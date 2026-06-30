import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EvidenceBoard } from '../../src/components/evidence/EvidenceBoard';
import { getCaseById } from '../../src/data/cases';
import { useCaseStore } from '../../src/stores/caseStore';
import { colors, font, spacing } from '../../src/theme';

export default function EvidenceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;

  if (!detectiveCase) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>No active investigation.</Text>
        <Pressable onPress={() => router.replace('/(game)')}>
          <Text style={styles.link}>Back to cases</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <EvidenceBoard
      detectiveCase={detectiveCase}
      topInset={insets.top}
      bottomInset={insets.bottom}
      onExit={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontSize: font.md },
  link: { color: colors.accent, fontSize: font.md, fontWeight: font.weightSemibold },
});
