import { FontAwesome5 } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSimAdStore } from '../../stores/simAdStore';
import { colors, fonts, spacing } from '../../theme';

const COUNT = 5;

/**
 * Full-screen simulated rewarded-video ad for Expo Go (real AdMob needs a dev
 * build). Root-mounted; opens over everything with a countdown, then a claim
 * button — so "Watch ad" feels like a real full-screen video, not a small box.
 */
export function SimulatedAdOverlay() {
  const insets = useSafeAreaInsets();
  const active = useSimAdStore((s) => s.active);
  const finish = useSimAdStore((s) => s.finish);
  const [left, setLeft] = useState(COUNT);

  useEffect(() => {
    if (!active) { setLeft(COUNT); return; }
    setLeft(COUNT);
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [active]);

  if (!active) return null;

  return (
    <View style={styles.wrap}>
      <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
        <Text style={styles.badge}>TEST AD · SIMULATED</Text>
        <Text style={styles.timer}>{left > 0 ? `Reward in ${left}s` : 'Ready'}</Text>
      </View>

      <View style={styles.stage}>
        <View style={styles.playBtn}><FontAwesome5 name="play" size={30} color="#fff" /></View>
        <Text style={styles.adTitle}>SIGNAL PREMIUM</Text>
        <Text style={styles.adSub}>Solve more cases, ad-free. Tap to learn more.</Text>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
        {left > 0 ? (
          <View style={styles.wait}><Text style={styles.waitText}>Watch to earn your reward…</Text></View>
        ) : (
          <Pressable onPress={finish} style={styles.claim}>
            <FontAwesome5 name="coins" size={14} color="#0A0A0F" />
            <Text style={styles.claimText}>CLAIM REWARD</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, backgroundColor: '#0b0b10', zIndex: 100 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  badge: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.textMuted, letterSpacing: 1, backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: 3 },
  timer: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textMuted },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  playBtn: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  adTitle: { fontFamily: fonts.display, fontSize: 30, color: '#fff', letterSpacing: 2, marginTop: spacing.md },
  adSub: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted },
  footer: { paddingHorizontal: spacing.lg },
  wait: { alignItems: 'center' },
  waitText: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted },
  claim: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: 8, paddingVertical: spacing.lg },
  claimText: { fontFamily: fonts.display, fontSize: 17, color: '#0A0A0F', letterSpacing: 2 },
});
