import { FontAwesome5 } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DetectiveCase } from '../../data/caseSchema';
import { useDailyCountdown } from '../../hooks/useDailyCountdown';
import { colors, fonts, spacing } from '../../theme';
import { Stamp } from './Stamp';

interface Props {
  detectiveCase: DetectiveCase;
  caseNumber?: number;
  onPress: () => void;
}

const DEVICES = [
  { icon: 'mobile-alt', label: 'MOBILE\nDEVICE' },
  { icon: 'university', label: 'BANK\nRECORDS' },
  { icon: 'video', label: 'CCTV\nFOOTAGE' },
] as const;

/** The hero DAILY CASE manila file (matches the "Signal Noir - Home Page" design). */
export function DailyCaseCard({ detectiveCase, caseNumber = 409, onPress }: Props) {
  const countdown = useDailyCountdown();

  return (
    <View style={styles.wrap}>
      <View style={styles.clip} />
      <View style={styles.tab}>
        <Text style={styles.tabText}>CASE FILE #{caseNumber}</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.kicker}>DAILY CASE</Text>
            <Text style={styles.timer}>{countdown}</Text>
            <Text style={styles.kickerSub}>TIME REMAINING</Text>
          </View>
          <Stamp label="DAILY" variant="red" rotate={8} />
        </View>

        <Text style={styles.title}>{detectiveCase.title}</Text>
        <Text style={styles.subtitle}>{detectiveCase.subtitle}</Text>
        <View style={styles.divider} />

        <View style={styles.devices}>
          {DEVICES.map((d, i) => (
            <View key={d.label} style={[styles.device, i < 2 && styles.deviceBorder]}>
              <FontAwesome5 name={d.icon} size={22} color={colors.ink} />
              <Text style={styles.deviceLabel}>{d.label}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={onPress} style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}>
          <Text style={styles.ctaText}>BEGIN INVESTIGATION</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14 },
  clip: {
    position: 'absolute',
    top: -10,
    left: 20,
    width: 12,
    height: 34,
    borderRadius: 6,
    borderWidth: 2.5,
    borderColor: '#9a9a9a',
    backgroundColor: 'transparent',
    zIndex: 3,
    transform: [{ rotate: '8deg' }],
  },
  tab: {
    position: 'absolute',
    top: -13,
    right: 16,
    backgroundColor: colors.paper,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderWidth: 1,
    borderColor: colors.paperBorder,
    borderBottomWidth: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    zIndex: 2,
  },
  tabText: { fontFamily: fonts.display, fontSize: 11, color: colors.ink, letterSpacing: 1.5 },
  card: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.paperBorder,
    borderRadius: 4,
    borderTopRightRadius: 0,
    padding: spacing.xl,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  kicker: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.ink, letterSpacing: 2 },
  timer: { fontFamily: fonts.display, fontSize: 36, color: colors.stampRed, letterSpacing: 2, marginVertical: 1 },
  kickerSub: { fontFamily: fonts.mono, fontSize: 9, color: '#6b6453', letterSpacing: 2 },
  title: { fontFamily: fonts.display, fontSize: 38, color: '#111', letterSpacing: 1, marginTop: spacing.lg, lineHeight: 40 },
  subtitle: { fontFamily: fonts.mono, fontSize: 13, color: colors.ink, marginTop: 6, lineHeight: 18 },
  divider: { height: 1, borderBottomWidth: 1, borderColor: '#a89e7d', borderStyle: 'dashed', marginVertical: spacing.lg },
  devices: { flexDirection: 'row', marginBottom: spacing.lg },
  device: { flex: 1, alignItems: 'center', gap: 8 },
  deviceBorder: { borderRightWidth: 1, borderRightColor: '#b3a988' },
  deviceLabel: { fontFamily: fonts.monoBold, fontSize: 9, color: '#5f5949', letterSpacing: 1, textAlign: 'center', lineHeight: 12 },
  cta: {
    backgroundColor: '#0d0d0d',
    paddingVertical: spacing.md,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPressed: { backgroundColor: colors.accent },
  ctaText: { fontFamily: fonts.display, fontSize: 18, color: '#fff', letterSpacing: 3 },
});
