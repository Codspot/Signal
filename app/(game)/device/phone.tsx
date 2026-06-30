import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FakePhone } from '../../../src/components/phone/FakePhone';
import { getCaseById } from '../../../src/data/cases';
import { useCaseStore } from '../../../src/stores/caseStore';
import { colors, font, spacing } from '../../../src/theme';

export default function PhoneScreen() {
  const router = useRouter();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const phone = detectiveCase?.devices.phone;

  if (!detectiveCase || !phone) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>This device is unavailable.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Back</Text>
        </Pressable>
      </View>
    );
  }

  const ownerName =
    detectiveCase.characters.victim.name.split(' ')[0] ?? 'Unknown';

  return <FakePhone phone={phone} ownerName={ownerName} onExit={() => router.back()} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontSize: font.md },
  link: { color: colors.accent, fontSize: font.md, fontWeight: font.weightSemibold },
});
