import { FontAwesome5 } from '@expo/vector-icons';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNav } from '../../src/components/ui/BottomNav';
import { useCaseStore } from '../../src/stores/caseStore';
import { useGameStore } from '../../src/stores/gameStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, spacing } from '../../src/theme';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();

  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const reduceMotion = useGameStore((s) => s.reduceMotion);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const toggleHaptics = useGameStore((s) => s.toggleHaptics);
  const toggleReduceMotion = useGameStore((s) => s.toggleReduceMotion);

  const resetProgress = () => {
    Alert.alert('Reset progress?', 'This clears all cases, evidence, coins and rank on this device. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => { usePlayerStore.getState().resetAll(); useCaseStore.getState().resetAll(); } },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Text style={styles.title}>SETTINGS</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}>
        <Text style={styles.section}>AUDIO &amp; FEEDBACK</Text>
        <View style={styles.card}>
          <Row icon="volume-up" label="Sound effects" value={soundEnabled} onToggle={toggleSound} />
          <Divider />
          <Row icon="music" label="Music" value={musicEnabled} onToggle={toggleMusic} />
          <Divider />
          <Row icon="mobile-alt" label="Haptics" value={hapticsEnabled} onToggle={toggleHaptics} />
          <Divider />
          <Row icon="eye" label="Reduce motion" value={reduceMotion} onToggle={toggleReduceMotion} />
        </View>

        <Text style={styles.section}>DATA</Text>
        <View style={styles.card}>
          <Pressable onPress={resetProgress} style={styles.actionRow}>
            <FontAwesome5 name="trash-alt" size={14} color={colors.stampRed} />
            <Text style={[styles.actionText, { color: colors.stampRed }]}>Reset progress (fresh start)</Text>
          </Pressable>
        </View>
        <Text style={styles.accountHint}>Account &amp; sign out live in your Profile — tap your avatar on the Cases screen.</Text>

        <Text style={styles.version}>SIGNAL · v1.1</Text>
      </ScrollView>
      <BottomNav active="SETTINGS" />
    </View>
  );
}

function Row({ icon, label, value, onToggle }: { icon: any; label: string; value: boolean; onToggle: () => void }) {
  return (
    <View style={styles.row}>
      <FontAwesome5 name={icon} size={15} color={colors.textMuted} style={{ width: 22 }} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.surfaceHigh, true: colors.accent }}
        thumbColor="#fff"
      />
    </View>
  );
}
function Divider() { return <View style={styles.divider} />; }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 2 },
  content: { padding: spacing.lg, gap: spacing.sm },
  section: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.textMuted, letterSpacing: 2, marginTop: spacing.md, marginBottom: spacing.xs },
  card: { backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowLabel: { flex: 1, fontFamily: fonts.mono, fontSize: 15, color: colors.text },
  divider: { height: 1, backgroundColor: colors.border },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  accountText: { fontFamily: fonts.mono, fontSize: 14, color: colors.text },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  actionText: { fontFamily: fonts.monoBold, fontSize: 15, color: colors.text },
  note: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted, paddingVertical: spacing.md },
  accountHint: { fontFamily: fonts.mono, fontSize: 12, color: colors.textFaint, textAlign: 'center', paddingHorizontal: spacing.lg, marginTop: spacing.md, lineHeight: 18 },
  version: { fontFamily: fonts.mono, fontSize: 11, color: colors.textFaint, textAlign: 'center', marginTop: spacing.xl },
});
