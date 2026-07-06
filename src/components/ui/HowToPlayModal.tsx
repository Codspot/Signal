import { FontAwesome5 } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, spacing } from '../../theme';

const STEPS: { icon: React.ComponentProps<typeof FontAwesome5>['name']; title: string; body: string }[] = [
  { icon: 'hand-pointer', title: 'TAP TO OPEN', body: "Open the victim's phone, bank and CCTV like real apps. Read everything — messages, photos, notes, calls." },
  { icon: 'fingerprint', title: 'HOLD TO LOG EVIDENCE', body: 'Found something suspicious? Press and HOLD it to pin it to your evidence board. Tapping just opens it.' },
  { icon: 'lock-open', title: 'CRACK THE LOCKS', body: 'Devices are locked. The clues you need are in the case file — a birthday, a PIN scribbled in a note. Think like a detective.' },
  { icon: 'project-diagram', title: 'CONNECT THE DOTS', body: 'On the corkboard, drag a string out of a red pin onto another card to link clues. Linking key evidence is a breakthrough.' },
  { icon: 'comments', title: 'BREAK THEM DOWN', body: "Interrogate suspects. Ask questions, then PRESENT evidence to catch them in a lie — before their lawyer arrives." },
];

/** One-time "how to investigate" coach, shown on the first device hub visit. */
export function HowToPlayModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.badge}><FontAwesome5 name="search" size={20} color={colors.accent} /></View>
          <Text style={styles.title}>HOW TO INVESTIGATE</Text>
          <Text style={styles.sub}>Five things every detective needs to know.</Text>
          <View style={styles.steps}>
            {STEPS.map((s) => (
              <View key={s.title} style={styles.step}>
                <View style={styles.stepIcon}><FontAwesome5 name={s.icon} size={15} color={colors.accent} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepTitle}>{s.title}</Text>
                  <Text style={styles.stepBody}>{s.body}</Text>
                </View>
              </View>
            ))}
          </View>
          <Pressable onPress={onClose} style={styles.cta}>
            <Text style={styles.ctaText}>START INVESTIGATING</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderTopWidth: 1, borderColor: colors.border, padding: spacing.xl, gap: spacing.sm },
  badge: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.text, letterSpacing: 2, textAlign: 'center' },
  sub: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted, textAlign: 'center', marginBottom: spacing.md },
  steps: { gap: spacing.md },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  stepIcon: { width: 40, height: 40, borderRadius: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  stepTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.text, letterSpacing: 1 },
  stepBody: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, lineHeight: 17, marginTop: 2 },
  cta: { backgroundColor: colors.accent, borderRadius: 8, paddingVertical: spacing.lg, alignItems: 'center', marginTop: spacing.lg },
  ctaText: { fontFamily: fonts.display, fontSize: 17, color: '#0A0A0F', letterSpacing: 2 },
});
