import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { tap } from '../../../src/services/feedback';
import { DeviceShell } from '../../../src/components/device/DeviceShell';
import { ClueItem } from '../../../src/components/phone/ClueItem';
import type { BankDevice } from '../../../src/data/caseSchema';
import { getCaseById } from '../../../src/data/cases';
import { useCaseStore } from '../../../src/stores/caseStore';
import { useRewardStore } from '../../../src/stores/rewardStore';
import { useEvidenceStore } from '../../../src/stores/evidenceStore';
import { useGameStore } from '../../../src/stores/gameStore';
import { colors, fonts, spacing } from '../../../src/theme';

const PAPER = '#ECE4CE';
const INK = '#1a1308';
const rupees = (n: number) => `${n < 0 ? '-' : '+'}₹${Math.abs(n).toLocaleString('en-IN')}`;

const FILLER = [
  { date: 'Tue', desc: 'SALARY CREDIT', sub: 'MEHTA ARCHITECTS', amount: 92000 },
  { date: 'Mon', desc: 'UPI PAYMENT', sub: 'BIG BAZAAR', amount: -2480 },
  { date: 'Sun', desc: 'CARD SWIPE', sub: 'CAFE NOIR', amount: -640 },
];

export default function BankScreen() {
  const router = useRouter();
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const bank = activeCaseId ? getCaseById(activeCaseId)?.devices.bank : undefined;

  return (
    <DeviceShell title="Bank Records" onBack={() => router.back()}>
      {bank ? <BankBody bank={bank} /> : <Text style={styles.note}>No bank records for this case.</Text>}
    </DeviceShell>
  );
}

function BankBody({ bank }: { bank: BankDevice }) {
  const collectedHasUnlock = useEvidenceStore((s) => !bank.unlockClueId || s.collectedClueIds.includes(bank.unlockClueId));
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const unlockDevice = useCaseStore((s) => s.unlockDevice);
  const alreadyOpen = useCaseStore((s) => (activeCaseId ? !!s.unlocked[activeCaseId]?.bank : false));
  const [pinOk, setPinOk] = useState(alreadyOpen);

  // Unlocked when: not locked; OR PIN entered; OR already cracked before
  // (persisted); OR (no PIN) the unlock clue has been collected.
  const unlocked = !bank.locked || pinOk || alreadyOpen || (!bank.pin && collectedHasUnlock);

  if (!unlocked) {
    return <LockedBank bank={bank} onUnlock={() => { setPinOk(true); useRewardStore.getState().show({ kind: 'unlock', label: 'RECORDS UNLOCKED' }); if (activeCaseId) unlockDevice(activeCaseId, 'bank'); }} />;
  }

  return (
    <View style={styles.statement}>
      <View style={styles.bankHead}>
        <FontAwesome5 name="university" size={20} color={INK} />
        <Text style={styles.bankName}>RIVERSIDE TRUST &amp; CO.</Text>
        <Text style={styles.bankSub}>CONFIDENTIAL FINANCIAL STATEMENT</Text>
      </View>
      <View style={styles.metaRows}>
        <Meta label="HOLDER" value="V. ████████" />
        <Meta label="ACCT" value="****8841" />
        <Meta label="PERIOD" value="OCT" />
      </View>
      <View style={styles.hr} />
      <View style={styles.thead}>
        <Text style={[styles.th, { flex: 1 }]}>DATE</Text>
        <Text style={[styles.th, { flex: 3 }]}>DESCRIPTION</Text>
        <Text style={[styles.th, { flex: 2, textAlign: 'right' }]}>AMOUNT</Text>
      </View>
      {FILLER.map((f, i) => <Row key={`f${i}`} date={f.date} desc={f.desc} sub={f.sub} amount={f.amount} />)}
      {bank.records.map((r, i) => (
        <ClueItem key={i} clueId={r.clueId} clueText={r.clueText} label={`${r.description} ${rupees(r.amount)}`}>
          <View style={styles.flaggedRow}>
            <Text style={[styles.cDate, styles.flaggedText]}>{r.date}</Text>
            <View style={{ flex: 3 }}>
              <Text style={[styles.cDesc, styles.flaggedText]}>{r.description}</Text>
              {r.location && <Text style={styles.cSub}>LOC: {r.location}</Text>}
            </View>
            <Text style={[styles.cAmount, styles.flaggedText, { flex: 2 }]}>{rupees(r.amount)}</Text>
            <View style={styles.flaggedStamp}><Text style={styles.flaggedStampText}>FLAGGED</Text></View>
          </View>
        </ClueItem>
      ))}
      <View style={styles.hr} />
      <Text style={styles.footNote}>* RETRIEVED VIA SUBPOENA 99-A</Text>
      <Text style={styles.footHi}>* HOLD FOR INVESTIGATOR REVIEW</Text>
      <Text style={styles.hint}><FontAwesome5 name="fingerprint" size={11} color={colors.accent} />  Long-press the flagged entry to log it</Text>
    </View>
  );
}

function LockedBank({ bank, onUnlock }: { bank: BankDevice; onUnlock: () => void }) {
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const [entry, setEntry] = useState('');
  const [wrong, setWrong] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const shake = useSharedValue(0);
  const pin = bank.pin ?? '';
  const len = pin.length || 4;

  const press = (k: string) => {
    tap();
    if (k === 'del') { setEntry((e) => e.slice(0, -1)); setWrong(false); return; }
    if (entry.length >= len) return;
    const next = entry + k;
    setWrong(false);
    if (next.length < len) { setEntry(next); return; }
    if (next === pin) {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setEntry(next); setTimeout(onUnlock, 140);
    } else {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setWrong(true);
      shake.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-7, { duration: 50 }), withTiming(7, { duration: 50 }), withTiming(0, { duration: 50 }));
      setTimeout(() => setEntry(''), 320);
    }
  };
  const dotsStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  return (
    <View>
      {/* redacted statement preview */}
      <View style={styles.lockedPreview}>
        <Text style={styles.bankName}>RIVERSIDE TRUST &amp; CO.</Text>
        <View style={styles.hr} />
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.redactRow}>
            <View style={[styles.redactBar, { width: 40 }]} />
            <View style={[styles.redactBar, { flex: 1, marginHorizontal: 8 }]} />
            <View style={[styles.redactBar, { width: 60 }]} />
          </View>
        ))}
        <View style={styles.lockOverlay}>
          <View style={styles.lockedStamp}><Text style={styles.lockedStampText}>LOCKED</Text></View>
        </View>
      </View>

      {/* PIN pad */}
      <Text style={styles.pinTitle}>ENTER BANK PIN</Text>
      <Animated.View style={[styles.dots, dotsStyle]}>
        {Array.from({ length: len }).map((_, i) => (
          <View key={i} style={[styles.dot, i < entry.length && styles.dotOn, wrong && styles.dotWrong]} />
        ))}
      </Animated.View>
      {wrong && <Text style={styles.wrongText}>Wrong PIN. Try again.</Text>}
      <View style={styles.pad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => (
          <View key={i} style={styles.keyCell}>
            {k === '' ? <View /> : k === 'del' ? (
              <Pressable style={styles.key} onPress={() => press('del')}><FontAwesome5 name="backspace" size={18} color={colors.textMuted} /></Pressable>
            ) : (
              <Pressable style={styles.keyCircle} onPress={() => press(k)}><Text style={styles.keyNum}>{k}</Text></Pressable>
            )}
          </View>
        ))}
      </View>
      <Pressable onPress={() => setShowHint((v) => !v)} style={styles.hintBtn}>
        <FontAwesome5 name="lightbulb" size={12} color={colors.textMuted} />
        <Text style={styles.hintBtnText}>{showHint ? (bank.pinHint ?? 'Find the PIN.') : 'Need a hint?'}</Text>
      </Pressable>
    </View>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return <View style={styles.metaRow}><Text style={styles.metaLabel}>{label}:</Text><Text style={styles.metaValue}>{value}</Text></View>;
}
function Row({ date, desc, sub, amount }: { date: string; desc: string; sub: string; amount: number }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.cDate, { flex: 1 }]}>{date}</Text>
      <View style={{ flex: 3 }}><Text style={styles.cDesc}>{desc}</Text><Text style={styles.cSub}>{sub}</Text></View>
      <Text style={[styles.cAmount, { flex: 2, color: amount < 0 ? '#8a3b2f' : INK }]}>{rupees(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.textMuted, fontFamily: fonts.mono, textAlign: 'center', marginTop: spacing.xxl },
  statement: { backgroundColor: PAPER, borderRadius: 3, padding: spacing.lg },
  bankHead: { alignItems: 'center', gap: 4 },
  bankName: { fontFamily: fonts.display, fontSize: 22, color: INK, letterSpacing: 1, textAlign: 'center' },
  bankSub: { fontFamily: fonts.mono, fontSize: 10, color: '#6b6453', letterSpacing: 1 },
  metaRows: { marginTop: spacing.md, gap: 3 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metaLabel: { fontFamily: fonts.monoBold, fontSize: 12, color: INK },
  metaValue: { fontFamily: fonts.monoBold, fontSize: 12, color: INK },
  hr: { height: 2, backgroundColor: INK, marginVertical: spacing.md },
  thead: { flexDirection: 'row', marginBottom: spacing.xs },
  th: { fontFamily: fonts.mono, fontSize: 9, color: '#6b6453', letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#cabfa0' },
  cDate: { fontFamily: fonts.mono, fontSize: 12, color: INK },
  cDesc: { fontFamily: fonts.monoBold, fontSize: 13, color: INK },
  cSub: { fontFamily: fonts.mono, fontSize: 10, color: '#8a7f60' },
  cAmount: { fontFamily: fonts.monoBold, fontSize: 13, textAlign: 'right' },
  flaggedRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.sm, backgroundColor: 'rgba(220,38,38,0.12)', borderRadius: 3 },
  flaggedText: { color: '#9b1c1c' },
  flaggedStamp: { position: 'absolute', right: 8, top: -2, borderWidth: 2, borderColor: colors.stampRed, borderRadius: 3, paddingHorizontal: 4, transform: [{ rotate: '-10deg' }] },
  flaggedStampText: { fontFamily: fonts.display, fontSize: 11, color: colors.stampRed, letterSpacing: 1 },
  footNote: { fontFamily: fonts.mono, fontSize: 9, color: '#6b6453', marginTop: 2 },
  footHi: { fontFamily: fonts.monoBold, fontSize: 9, color: INK, backgroundColor: '#e8d98a', alignSelf: 'flex-start', paddingHorizontal: 4, marginTop: 4 },
  hint: { fontFamily: fonts.mono, fontSize: 11, color: '#6b6453', textAlign: 'center', marginTop: spacing.md },

  // locked
  lockedPreview: { backgroundColor: PAPER, borderRadius: 3, padding: spacing.lg, overflow: 'hidden' },
  redactRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  redactBar: { height: 12, borderRadius: 2, backgroundColor: '#000', opacity: 0.18 },
  lockOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(212,201,168,0.55)' },
  lockedStamp: { borderWidth: 3, borderColor: colors.stampRed, borderRadius: 4, paddingHorizontal: spacing.lg, paddingVertical: 4, transform: [{ rotate: '-12deg' }] },
  lockedStampText: { fontFamily: fonts.display, fontSize: 28, color: colors.stampRed, letterSpacing: 3 },
  pinTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 2, textAlign: 'center', marginTop: spacing.xl },
  dots: { flexDirection: 'row', gap: 18, alignSelf: 'center', marginTop: spacing.md },
  dot: { width: 13, height: 13, borderRadius: 7, borderWidth: 1.5, borderColor: colors.textMuted },
  dotOn: { backgroundColor: colors.text, borderColor: colors.text },
  dotWrong: { borderColor: colors.stampRed },
  wrongText: { color: colors.stampRed, fontFamily: fonts.mono, fontSize: 12, textAlign: 'center', marginTop: spacing.sm },
  pad: { width: 260, alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.lg },
  keyCell: { width: '33.333%', alignItems: 'center', marginVertical: spacing.sm },
  keyCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  keyNum: { color: colors.text, fontFamily: fonts.display, fontSize: 26 },
  key: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  hintBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: spacing.sm, paddingVertical: spacing.sm },
  hintBtnText: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 13, textAlign: 'center', maxWidth: 280 },
});
