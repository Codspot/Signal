import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DocumentGrid } from '../../device/DocumentGrid';
import type { VaultApp as VaultAppData } from '../../../data/caseSchema';
import { tap } from '../../../services/feedback';
import { useCaseStore } from '../../../stores/caseStore';
import { useGameStore } from '../../../stores/gameStore';
import { useRewardStore } from '../../../stores/rewardStore';
import { colors, fonts, spacing } from '../../../theme';

/**
 * The app that is not what its icon says. It looks and behaves like a phone
 * calculator; typing the right number and pressing = opens what the victim
 * hid. The code is found elsewhere in the case, so this is the second door of
 * a chain — the player sees the door long before they hold the key.
 */
export function VaultApp({ vault, onBack }: { vault: VaultAppData; onBack: () => void }) {
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const unlockDevice = useCaseStore((s) => s.unlockDevice);
  const alreadyOpen = useCaseStore((s) => (activeCaseId ? !!s.unlocked[activeCaseId]?.vault : false));
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);

  const [open, setOpen] = useState(alreadyOpen);
  const [entry, setEntry] = useState('0');
  const [wrong, setWrong] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const name = vault.disguisedAs ?? 'Calculator';

  const press = (k: string) => {
    tap();
    setWrong(false);
    if (k === 'AC') return setEntry('0');
    if (k === '=') {
      if (entry === vault.pin) {
        if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        useRewardStore.getState().show({ kind: 'unlock', label: 'HIDDEN VAULT OPEN' });
        if (activeCaseId) unlockDevice(activeCaseId, 'vault');
        setOpen(true);
      } else {
        if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setWrong(true);
        setEntry('0');
      }
      return;
    }
    // operators are decoration — this calculator only ever adds up to one thing
    if ('+-x÷%'.includes(k)) return;
    setEntry((e) => (e === '0' ? k : e.length < 12 ? e + k : e));
  };

  if (open) {
    return (
      <View style={styles.vault}>
        <View style={styles.vaultHeader}>
          <Pressable onPress={onBack} hitSlop={10} style={styles.vaultBack}>
            <FontAwesome5 name="chevron-left" size={14} color={colors.accent} />
            <Text style={styles.vaultBackText}>HOME</Text>
          </Pressable>
          <Text style={styles.vaultTitle}>HIDDEN — {name.toUpperCase()}</Text>
          <View style={{ width: 62 }} />
        </View>
        <ScrollView contentContainerStyle={styles.vaultBody}>
          <Text style={styles.vaultNote}>
            Behind the {name.toLowerCase()}. Hold an item to log it as evidence.
          </Text>
          <DocumentGrid items={vault.items} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.calc}>
      <Pressable onPress={onBack} hitSlop={12} style={styles.calcBack}>
        <FontAwesome5 name="chevron-left" size={16} color="#fff" />
      </Pressable>

      <View style={styles.display}>
        <Text style={styles.displayText} numberOfLines={1} adjustsFontSizeToFit>{entry}</Text>
        {wrong && <Text style={styles.err}>ERROR</Text>}
      </View>

      <View style={styles.pad}>
        {['AC', '%', '÷', 'x', '7', '8', '9', '-', '4', '5', '6', '+', '1', '2', '3', '=', '0', '.', '⌫', ''].map((k, i) => {
          const isOp = '÷x-+='.includes(k) && k !== '';
          const isTop = k === 'AC' || k === '%';
          if (k === '') return <View key={i} style={styles.keyCell} />;
          return (
            <View key={i} style={styles.keyCell}>
              <Pressable
                style={[styles.key, isOp && styles.keyOp, isTop && styles.keyTop]}
                onPress={() => (k === '⌫' ? setEntry((e) => (e.length > 1 ? e.slice(0, -1) : '0')) : press(k))}
                accessibilityLabel={k}
              >
                <Text style={[styles.keyText, isTop && styles.keyTextTop]}>{k}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <Pressable onPress={() => setShowHint((v) => !v)} style={styles.hintBtn}>
        <FontAwesome5 name="lightbulb" size={11} color="rgba(255,255,255,0.55)" />
        <Text style={styles.hintText}>
          {showHint ? (vault.pinHint ?? 'This app has been opened far more often than anyone here does maths.') : 'Something is off about this app'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  calc: { flex: 1, backgroundColor: '#000', paddingHorizontal: spacing.sm },
  calcBack: { position: 'absolute', top: spacing.sm, left: spacing.md, zIndex: 2, padding: 6 },
  display: { minHeight: 150, justifyContent: 'flex-end', alignItems: 'flex-end', paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  displayText: { color: '#fff', fontSize: 66, fontWeight: '300' },
  err: { color: '#FF453A', fontSize: 13, fontFamily: fonts.mono, marginTop: 4 },
  pad: { flexDirection: 'row', flexWrap: 'wrap' },
  keyCell: { width: '25%', alignItems: 'center', marginVertical: 6 },
  key: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#333', alignItems: 'center', justifyContent: 'center' },
  keyOp: { backgroundColor: '#FF9F0A' },
  keyTop: { backgroundColor: '#A5A5A5' },
  keyText: { color: '#fff', fontSize: 30, fontWeight: '400' },
  keyTextTop: { color: '#000' },
  hintBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.md },
  hintText: { color: 'rgba(255,255,255,0.55)', fontSize: 12, fontFamily: fonts.mono, textAlign: 'center', maxWidth: 300 },

  vault: { flex: 1, backgroundColor: colors.bg },
  vaultHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  vaultBack: { flexDirection: 'row', alignItems: 'center', gap: 4, width: 62 },
  vaultBackText: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 1 },
  vaultTitle: { fontFamily: fonts.display, fontSize: 14, color: colors.text, letterSpacing: 1.5 },
  vaultBody: { padding: spacing.md, gap: spacing.md },
  vaultNote: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 12 },
});
