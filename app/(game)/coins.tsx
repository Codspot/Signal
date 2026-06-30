import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COIN_REWARDS, HINT_COSTS, usePlayerStore } from '../../src/stores/playerStore';
import { useGameStore } from '../../src/stores/gameStore';
import { colors, fonts, radius, spacing } from '../../src/theme';

const AD_SECONDS = 4;

export default function CoinsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const coins = usePlayerStore((s) => s.coins);
  const earnCoins = usePlayerStore((s) => s.earnCoins);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);

  // simulated rewarded video: counts down, then grants coins.
  // Swap this block for a real AdMob rewarded unit at launch.
  const [adLeft, setAdLeft] = useState<number | null>(null);
  const [reward, setReward] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const watchAd = () => {
    if (adLeft !== null) return;
    setReward(null);
    setAdLeft(AD_SECONDS);
    timer.current = setInterval(() => {
      setAdLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          if (timer.current) clearInterval(timer.current);
          earnCoins(COIN_REWARDS.rewardedVideo);
          if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          setReward(COIN_REWARDS.rewardedVideo);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const watching = adLeft !== null;

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}><FontAwesome5 name="arrow-left" size={18} color={colors.text} /></Pressable>
        <Text style={styles.topTitle}>SIGNAL COINS</Text>
        <View style={{ width: 18 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]} showsVerticalScrollIndicator={false}>
        {/* Balance */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>YOUR BALANCE</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.coinBig}>🪙</Text>
            <Text style={styles.balanceNum}>{coins}</Text>
          </View>
          <Text style={styles.balanceSub}>Spend coins on hints when a case goes cold.</Text>
        </View>

        {/* Watch to earn */}
        <Text style={styles.section}>EARN COINS</Text>
        <View style={styles.earnCard}>
          <View style={styles.earnIcon}><FontAwesome5 name="play" size={18} color="#0A0A0F" /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.earnTitle}>Watch a short clip</Text>
            <Text style={styles.earnSub}>+{COIN_REWARDS.rewardedVideo} coins per video</Text>
          </View>
          <Pressable disabled={watching} onPress={watchAd} style={[styles.watchBtn, watching && styles.watchBtnOff]}>
            <Text style={styles.watchText}>{watching ? `${adLeft}s` : 'WATCH'}</Text>
          </Pressable>
        </View>

        {watching && (
          <Animated.View entering={FadeIn} style={styles.adPlaying}>
            <FontAwesome5 name="ad" size={28} color={colors.textMuted} />
            <Text style={styles.adPlayingText}>Ad playing… {adLeft}s</Text>
            <Text style={styles.adHint}>Reward unlocks when the clip finishes</Text>
          </Animated.View>
        )}

        {reward !== null && (
          <Animated.View entering={FadeIn} style={styles.rewardBanner}>
            <Text style={styles.rewardText}>+{reward} 🪙 added to your balance</Text>
          </Animated.View>
        )}

        {/* How coins work */}
        <Text style={styles.section}>HOW IT WORKS</Text>
        <View style={styles.infoCard}>
          <InfoRow icon="search" text={`Find a clue while investigating`} amount={`+${COIN_REWARDS.clueFound}`} positive />
          <InfoRow icon="gavel" text="Solve a case" amount={`+${COIN_REWARDS.caseSolved}`} positive />
          <View style={styles.infoDivider} />
          <InfoRow icon="search-location" text="Hint: where's the next clue" amount={`-${HINT_COSTS.nextClue}`} />
          <InfoRow icon="stream" text="Hint: next timeline gap" amount={`-${HINT_COSTS.timelineGap}`} />
        </View>

        <Text style={styles.disclaimer}>Rewarded video is simulated in this build. A real ad unit drops in here at launch.</Text>
      </ScrollView>
    </View>
  );
}

function InfoRow({ icon, text, amount, positive }: { icon: string; text: string; amount: string; positive?: boolean }) {
  return (
    <View style={styles.infoRow}>
      <FontAwesome5 name={icon} size={13} color={colors.textMuted} style={{ width: 22 }} />
      <Text style={styles.infoText}>{text}</Text>
      <Text style={[styles.infoAmount, { color: positive ? colors.success : colors.warning }]}>{amount} 🪙</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  topTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 2 },
  content: { padding: spacing.lg, gap: spacing.md },
  balanceCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.accentDim, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center', gap: spacing.xs },
  balanceLabel: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.textMuted, letterSpacing: 2 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coinBig: { fontSize: 34 },
  balanceNum: { fontFamily: fonts.display, fontSize: 52, color: '#FFD56B' },
  balanceSub: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  section: { fontFamily: fonts.display, fontSize: 14, color: colors.textMuted, letterSpacing: 3, marginTop: spacing.md },
  earnCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.lg },
  earnIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center' },
  earnTitle: { fontFamily: fonts.monoBold, fontSize: 15, color: colors.text },
  earnSub: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  watchBtn: { backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  watchBtnOff: { backgroundColor: colors.surfaceHigh },
  watchText: { fontFamily: fonts.display, fontSize: 15, color: '#0A0A0F', letterSpacing: 1 },
  adPlaying: { alignItems: 'center', gap: spacing.sm, backgroundColor: '#000', borderRadius: radius.md, padding: spacing.xxl },
  adPlayingText: { fontFamily: fonts.monoBold, fontSize: 16, color: colors.text },
  adHint: { fontFamily: fonts.mono, fontSize: 11, color: colors.textFaint },
  rewardBanner: { backgroundColor: 'rgba(61,214,140,0.12)', borderWidth: 1, borderColor: colors.success, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  rewardText: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.success },
  infoCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  infoText: { flex: 1, fontFamily: fonts.mono, fontSize: 13, color: colors.text },
  infoAmount: { fontFamily: fonts.monoBold, fontSize: 13 },
  infoDivider: { height: 1, backgroundColor: colors.border },
  disclaimer: { fontFamily: fonts.mono, fontSize: 11, color: colors.textFaint, textAlign: 'center', marginTop: spacing.sm, lineHeight: 16 },
});
