import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { getCaseById } from '../../data/cases';
import { nextClueHint, nextGapHint } from '../../data/hints';
import { useCaseStore } from '../../stores/caseStore';
import { useEvidenceStore } from '../../stores/evidenceStore';
import { HINT_COSTS, usePlayerStore } from '../../stores/playerStore';
import { colors, fonts, radius, spacing } from '../../theme';

type Reveal = { ok: true; title: string; body: string } | { ok: false; reason: string };

/** A coin-spending hint button. Self-contained: reads the active case, collected
 *  clues and coin balance, and reveals where to look next. */
export function HintButton({ compact }: { compact?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reveal, setReveal] = useState<Reveal | null>(null);

  const coins = usePlayerStore((s) => s.coins);
  const spendCoins = usePlayerStore((s) => s.spendCoins);
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;

  const close = () => { setOpen(false); setReveal(null); };

  const buyNextClue = () => {
    if (!detectiveCase) return;
    const hint = nextClueHint(detectiveCase, collectedClueIds);
    if (!hint) { setReveal({ ok: true, title: 'NOTHING LEFT TO FIND', body: 'You have already collected every key clue in this case.' }); return; }
    if (!spendCoins(HINT_COSTS.nextClue)) { setReveal({ ok: false, reason: 'short' }); return; }
    setReveal({ ok: true, title: 'WHERE TO LOOK', body: `Search here next: ${hint.location}. Something there is worth logging.` });
  };

  const buyGap = () => {
    if (!detectiveCase) return;
    const gap = nextGapHint(detectiveCase, collectedClueIds);
    if (!gap) { setReveal({ ok: true, title: 'TIMELINE COMPLETE', body: 'No gaps remain — your reconstruction of the night is whole.' }); return; }
    if (!spendCoins(HINT_COSTS.timelineGap)) { setReveal({ ok: false, reason: 'short' }); return; }
    setReveal({ ok: true, title: 'TIMELINE GAP', body: `There's a missing event around ${gap.time}${gap.source ? ` — check the ${gap.source.toLowerCase()}` : ''}.` });
  };

  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={[styles.btn, compact && styles.btnCompact]}>
        <FontAwesome5 name="lightbulb" size={compact ? 12 : 14} color={colors.warning} solid />
        {!compact && <Text style={styles.btnText}>HINT</Text>}
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <View style={styles.head}>
              <Text style={styles.kicker}>BUY A HINT</Text>
              <View style={styles.balance}><Text style={styles.balanceText}>{coins}</Text><Text style={styles.coin}>🪙</Text></View>
            </View>

            {reveal ? (
              reveal.ok ? (
                <View style={styles.revealCard}>
                  <Text style={styles.revealTitle}>{reveal.title}</Text>
                  <Text style={styles.revealBody}>{reveal.body}</Text>
                  <Pressable onPress={close} style={styles.doneBtn}><Text style={styles.doneText}>GOT IT</Text></Pressable>
                </View>
              ) : (
                <View style={styles.revealCard}>
                  <Text style={styles.revealTitle}>NOT ENOUGH COINS</Text>
                  <Text style={styles.revealBody}>You need more Signal Coins. Earn some by watching a clip, then come back.</Text>
                  <Pressable onPress={() => { close(); router.push('/(game)/coins'); }} style={styles.earnBtn}>
                    <FontAwesome5 name="play-circle" size={14} color="#0A0A0F" />
                    <Text style={styles.earnText}>EARN COINS</Text>
                  </Pressable>
                </View>
              )
            ) : (
              <>
                <HintRow icon="search-location" title="Where's the next clue?" sub="Points you to the device to search" cost={HINT_COSTS.nextClue} coins={coins} onPress={buyNextClue} />
                <HintRow icon="stream" title="What am I missing on the timeline?" sub="Reveals the next gap to chase" cost={HINT_COSTS.timelineGap} coins={coins} onPress={buyGap} />
                <Pressable onPress={() => { close(); router.push('/(game)/coins'); }} style={styles.earnLink}>
                  <FontAwesome5 name="plus-circle" size={12} color={colors.accent} />
                  <Text style={styles.earnLinkText}>Need more coins? Earn free coins</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

function HintRow({ icon, title, sub, cost, coins, onPress }: { icon: string; title: string; sub: string; cost: number; coins: number; onPress: () => void }) {
  const afford = coins >= cost;
  return (
    <Pressable onPress={onPress} style={styles.hintRow}>
      <View style={styles.hintIcon}><FontAwesome5 name={icon} size={16} color={colors.accent} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.hintTitle}>{title}</Text>
        <Text style={styles.hintSub}>{sub}</Text>
      </View>
      <View style={[styles.priceTag, !afford && styles.priceTagOff]}>
        <Text style={[styles.priceText, !afford && styles.priceTextOff]}>{cost}</Text>
        <Text style={styles.coinSm}>🪙</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(234,179,8,0.5)', borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  btnCompact: { paddingHorizontal: spacing.sm, gap: 0 },
  btnText: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.warning, letterSpacing: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surfaceHigh },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 2 },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 4 },
  balanceText: { fontFamily: fonts.monoBold, fontSize: 14, color: '#FFD56B' },
  coin: { fontSize: 13 },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
  hintIcon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  hintTitle: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.text },
  hintSub: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, marginTop: 2 },
  priceTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,213,107,0.12)', borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  priceTagOff: { backgroundColor: colors.surfaceHigh },
  priceText: { fontFamily: fonts.monoBold, fontSize: 14, color: '#FFD56B' },
  priceTextOff: { color: colors.textFaint },
  coinSm: { fontSize: 12 },
  earnLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.sm },
  earnLinkText: { fontFamily: fonts.mono, fontSize: 13, color: colors.accent },
  revealCard: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.accentDim, borderRadius: radius.md, padding: spacing.lg, gap: spacing.sm },
  revealTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.accent, letterSpacing: 1 },
  revealBody: { fontFamily: fonts.mono, fontSize: 14, color: colors.text, lineHeight: 20 },
  doneBtn: { backgroundColor: colors.surfaceHigh, borderRadius: radius.sm, paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.xs },
  doneText: { fontFamily: fonts.display, fontSize: 15, color: colors.text, letterSpacing: 1 },
  earnBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.warning, borderRadius: radius.sm, paddingVertical: spacing.md, marginTop: spacing.xs },
  earnText: { fontFamily: fonts.display, fontSize: 15, color: '#0A0A0F', letterSpacing: 1 },
});
