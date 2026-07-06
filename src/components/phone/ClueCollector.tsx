import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useEvidenceStore } from '../../stores/evidenceStore';
import { useGameStore } from '../../stores/gameStore';
import { COIN_REWARDS, usePlayerStore } from '../../stores/playerStore';
import { useRewardStore } from '../../stores/rewardStore';
import { colors, fonts, radius, spacing } from '../../theme';
import { ClueToast } from './ClueToast';

type CollectFn = (clueId: string, clueText?: string) => void;

interface ClueApi {
  /** Collect immediately (used internally / by the confirm action). */
  collect: CollectFn;
  /** Long-press entry point: opens a popup asking to log the clue to evidence. */
  promptCollect: (clueId: string, clueText: string | undefined, label: string) => void;
}

const Ctx = createContext<ClueApi | null>(null);

export function ClueCollectorProvider({ children }: { children: React.ReactNode }) {
  const collectClue = useEvidenceStore((s) => s.collectClue);
  const has = useEvidenceStore((s) => s.hasClue);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const earnCoins = usePlayerStore((s) => s.earnCoins);

  const [toast, setToast] = useState({ visible: false, text: '', coins: 0 });
  const [sheet, setSheet] = useState<{ clueId: string; clueText: string; label: string } | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const collect = useCallback<CollectFn>((clueId, clueText = '') => {
    const isNew = collectClue(clueId);
    if (!isNew) return;
    earnCoins(COIN_REWARDS.clueFound);
    useRewardStore.getState().show({ kind: 'coins', amount: COIN_REWARDS.clueFound });
    if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setToast({ visible: true, text: clueText, coins: COIN_REWARDS.clueFound });
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2600);
  }, [collectClue, hapticsEnabled, earnCoins]);

  const promptCollect = useCallback((clueId: string, clueText: string | undefined, label: string) => {
    if (hapticsEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setSheet({ clueId, clueText: clueText ?? label, label });
  }, [hapticsEnabled]);

  const confirm = () => {
    if (sheet) collect(sheet.clueId, sheet.clueText);
    setSheet(null);
  };

  return (
    <Ctx.Provider value={{ collect, promptCollect }}>
      {children}
      <ClueToast visible={toast.visible} text={toast.text} coins={toast.coins} />

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)} statusBarTranslucent>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSheet(null)} />
          {sheet && (
          <View style={styles.sheet}>
            <Text style={styles.sheetKicker}>DETECTIVE · LOG EVIDENCE</Text>
            <View style={styles.grabber} />
            <View style={styles.previewRow}>
              <FontAwesome5 name="search" size={16} color={colors.accent} />
              <Text style={styles.preview} numberOfLines={2}>{sheet.label}</Text>
            </View>
            {has(sheet.clueId) ? (
              <View style={styles.already}>
                <FontAwesome5 name="check-circle" size={14} color={colors.success} />
                <Text style={styles.alreadyText}>Already logged to evidence</Text>
              </View>
            ) : (
              <Pressable onPress={confirm} style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}>
                <FontAwesome5 name="folder-plus" size={15} color="#0A0A0F" />
                <Text style={styles.addText}>ADD TO EVIDENCE</Text>
              </Pressable>
            )}
            <Pressable onPress={() => setSheet(null)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
          )}
        </View>
      </Modal>
    </Ctx.Provider>
  );
}

export function useClueCollector(): ClueApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useClueCollector must be used inside ClueCollectorProvider');
  return ctx;
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)', zIndex: 100 },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  sheetKicker: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.accent, letterSpacing: 2, textAlign: 'center' },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surfaceHigh },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  preview: { flex: 1, color: colors.textMuted, fontFamily: fonts.mono, fontSize: 13, lineHeight: 18 },
  addBtn: { backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  addText: { color: '#0A0A0F', fontFamily: fonts.display, fontSize: 16, letterSpacing: 2 },
  already: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  alreadyText: { color: colors.success, fontFamily: fonts.monoBold, fontSize: 13 },
  cancelBtn: { paddingVertical: spacing.sm, alignItems: 'center' },
  cancelText: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 15 },
});
