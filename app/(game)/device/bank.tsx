import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { DeviceShell } from '../../../src/components/device/DeviceShell';
import { ClueItem } from '../../../src/components/phone/ClueItem';
import { getCaseById } from '../../../src/data/cases';
import { useCaseStore } from '../../../src/stores/caseStore';
import { useEvidenceStore } from '../../../src/stores/evidenceStore';
import { colors, fonts, spacing } from '../../../src/theme';

const PAPER = '#ECE4CE';
const INK = '#1a1308';

function rupees(n: number) {
  return `${n < 0 ? '-' : '+'}₹${Math.abs(n).toLocaleString('en-IN')}`;
}

// Decorative filler transactions so the statement reads like a real ledger.
const FILLER = [
  { date: 'Tue', desc: 'SALARY CREDIT', sub: 'MEHTA ARCHITECTS', amount: 92000 },
  { date: 'Mon', desc: 'UPI PAYMENT', sub: 'BIG BAZAAR', amount: -2480 },
  { date: 'Sun', desc: 'CARD SWIPE', sub: 'CAFE NOIR', amount: -640 },
];

export default function BankScreen() {
  const router = useRouter();
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const bank = activeCaseId ? getCaseById(activeCaseId)?.devices.bank : undefined;
  const unlocked = useEvidenceStore((s) =>
    !bank?.locked || !bank.unlockClueId || s.collectedClueIds.includes(bank.unlockClueId),
  );

  return (
    <DeviceShell title="Bank Records" onBack={() => router.back()}>
      {!bank ? (
        <Text style={styles.note}>No bank records for this case.</Text>
      ) : !unlocked ? (
        <View style={styles.lockedCard}>
          <View style={styles.lockedStamp}><Text style={styles.lockedStampText}>LOCKED</Text></View>
          <FontAwesome5 name="lock" size={40} color="#9a8f70" />
          <Text style={styles.lockedHint}>REQUIRES DECRYPTION PIN.{'\n'}People keep PINs in their Notes — check the phone.</Text>
        </View>
      ) : (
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

          {FILLER.map((f, i) => (
            <Row key={`f${i}`} date={f.date} desc={f.desc} sub={f.sub} amount={f.amount} />
          ))}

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
          <Text style={styles.footNote}>* ALTERATION OF THIS DOCUMENT IS A FEDERAL OFFENSE</Text>
          <Text style={styles.footHi}>* HOLD FOR INVESTIGATOR REVIEW</Text>
          <Text style={styles.hint}><FontAwesome5 name="fingerprint" size={11} color={colors.accent} />  Long-press the flagged entry to log it</Text>
        </View>
      )}
    </DeviceShell>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}:</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function Row({ date, desc, sub, amount }: { date: string; desc: string; sub: string; amount: number }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.cDate, { flex: 1 }]}>{date}</Text>
      <View style={{ flex: 3 }}>
        <Text style={styles.cDesc}>{desc}</Text>
        <Text style={styles.cSub}>{sub}</Text>
      </View>
      <Text style={[styles.cAmount, { flex: 2, color: amount < 0 ? '#8a3b2f' : INK }]}>{rupees(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.textMuted, fontFamily: fonts.mono, textAlign: 'center', marginTop: spacing.xxl },
  statement: { backgroundColor: PAPER, borderRadius: 3, padding: spacing.lg },
  bankHead: { alignItems: 'center', gap: 4 },
  bankName: { fontFamily: fonts.display, fontSize: 22, color: INK, letterSpacing: 1 },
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
  lockedCard: { backgroundColor: PAPER, borderRadius: 3, padding: spacing.xxl, alignItems: 'center', gap: spacing.md, marginTop: spacing.lg, opacity: 0.92 },
  lockedStamp: { borderWidth: 3, borderColor: colors.stampRed, borderRadius: 4, paddingHorizontal: spacing.md, paddingVertical: 2, transform: [{ rotate: '-12deg' }] },
  lockedStampText: { fontFamily: fonts.display, fontSize: 24, color: colors.stampRed, letterSpacing: 3 },
  lockedHint: { fontFamily: fonts.mono, fontSize: 12, color: '#6b6453', textAlign: 'center', lineHeight: 18 },
});
