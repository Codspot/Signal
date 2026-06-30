import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { tryUnlock } from '../../data/achievements';
import { useGameStore } from '../../stores/gameStore';
import { DAILY_LADDER, usePlayerStore } from '../../stores/playerStore';
import { colors, fonts, radius, spacing } from '../../theme';

function ymd(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** A once-a-day check-in reward. Auto-appears on Home when today is unclaimed;
 *  escalating coins build a return-every-day habit, resetting if a day is missed. */
export function DailyRewardModal() {
  const lastCheckIn = usePlayerStore((s) => s.lastCheckIn);
  const checkInDay = usePlayerStore((s) => s.checkInDay);
  const claimDailyReward = usePlayerStore((s) => s.claimDailyReward);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);

  const { today, isConsecutive } = useMemo(() => {
    const now = new Date();
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    return { today: ymd(now), isConsecutive: lastCheckIn === ymd(y) };
  }, [lastCheckIn]);

  const claimable = lastCheckIn !== today;
  const claimDay = isConsecutive ? (checkInDay % DAILY_LADDER.length) + 1 : 1;

  const [visible, setVisible] = useState(false);
  const [claimedAmount, setClaimedAmount] = useState<number | null>(null);

  useEffect(() => { if (claimable) setVisible(true); }, [claimable]);

  const onClaim = () => {
    const res = claimDailyReward(today, isConsecutive);
    if (res) {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (res.day === 7) tryUnlock('week_streak');
      setClaimedAmount(res.coins);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setVisible(false)} />
        <Animated.View entering={ZoomIn.duration(260)} style={styles.card}>
          <Text style={styles.kicker}>DAILY CHECK-IN</Text>
          <Text style={styles.title}>{claimedAmount !== null ? 'REWARD CLAIMED' : 'WELCOME BACK, DETECTIVE'}</Text>

          {/* 7-day ladder */}
          <View style={styles.ladder}>
            {DAILY_LADDER.map((amt, i) => {
              const day = i + 1;
              const isToday = claimable ? day === claimDay : day === checkInDay;
              const past = claimable ? day < claimDay : day <= checkInDay;
              const claimedNow = claimedAmount !== null && day === claimDay;
              return (
                <View key={day} style={[styles.day, isToday && styles.dayToday, (past || claimedNow) && styles.dayPast, day === 7 && styles.dayBig]}>
                  {past || claimedNow ? (
                    <FontAwesome5 name="check" size={12} color={colors.success} />
                  ) : (
                    <>
                      <Text style={[styles.coinAmt, isToday && styles.coinAmtToday]}>{amt}</Text>
                      <Text style={styles.coinTiny}>🪙</Text>
                    </>
                  )}
                  <Text style={[styles.dayLabel, isToday && { color: colors.accent }]}>D{day}</Text>
                </View>
              );
            })}
          </View>

          {claimedAmount !== null ? (
            <Animated.View entering={FadeIn}>
              <Text style={styles.claimedText}>+{claimedAmount} 🪙 added to your balance</Text>
              <Pressable onPress={() => setVisible(false)} style={styles.doneBtn}><Text style={styles.doneText}>CONTINUE</Text></Pressable>
            </Animated.View>
          ) : (
            <Pressable onPress={onClaim} style={styles.claimBtn}>
              <FontAwesome5 name="coins" size={15} color="#0A0A0F" />
              <Text style={styles.claimText}>CLAIM {DAILY_LADDER[claimDay - 1]} COINS</Text>
            </Pressable>
          )}
          <Text style={styles.foot}>Come back every day — miss one and the streak resets.</Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.7)', padding: spacing.lg },
  card: { width: '100%', maxWidth: 380, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.accentDim, borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', gap: spacing.md },
  kicker: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 3 },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 1, textAlign: 'center' },
  ladder: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginVertical: spacing.sm },
  day: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayToday: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  dayPast: { borderColor: 'rgba(61,214,140,0.4)', backgroundColor: 'rgba(61,214,140,0.08)' },
  dayBig: { width: 90 },
  coinAmt: { fontFamily: fonts.display, fontSize: 18, color: colors.textMuted },
  coinAmtToday: { color: '#FFD56B' },
  coinTiny: { fontSize: 10 },
  dayLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textFaint, letterSpacing: 1 },
  claimBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, alignSelf: 'stretch' },
  claimText: { fontFamily: fonts.display, fontSize: 17, color: '#0A0A0F', letterSpacing: 1 },
  claimedText: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.success, textAlign: 'center', marginBottom: spacing.md },
  doneBtn: { backgroundColor: colors.surfaceHigh, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
  doneText: { fontFamily: fonts.display, fontSize: 16, color: colors.text, letterSpacing: 1 },
  foot: { fontFamily: fonts.mono, fontSize: 11, color: colors.textFaint, textAlign: 'center' },
});
