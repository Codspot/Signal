import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { makeMutable, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { DetectiveCase } from '../../data/caseSchema';
import { extractClues } from '../../data/clues';
import { useEvidenceStore } from '../../stores/evidenceStore';
import { useGameStore } from '../../stores/gameStore';
import { colors, fonts, spacing } from '../../theme';
import { CARD_H, CARD_W, ClueCard, type Importance } from './ClueCard';
import { ConnectionLayer, type CardPositions } from './ConnectionLayer';

interface Props {
  detectiveCase: DetectiveCase;
  topInset: number;
  bottomInset: number;
  onExit: () => void;
}

const { width: SW, height: SH } = Dimensions.get('window');
const CANVAS_W = Math.round(SW * 1.6);
const CANVAS_H = Math.round(SH * 1.7);

function layoutFor(i: number) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  return { x: 40 + col * (CARD_W + 60) + (((i * 37) % 30) - 15), y: 120 + row * (CARD_H + 70) + (((i * 53) % 24) - 12) };
}

export function EvidenceBoard({ detectiveCase, topInset, bottomInset, onExit }: Props) {
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const connections = useEvidenceStore((s) => s.connections);
  const addConnection = useEvidenceStore((s) => s.addConnection);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);

  const clueMap = useMemo(() => extractClues(detectiveCase), [detectiveCase]);
  const required = useMemo(() => new Set(detectiveCase.solution.requiredClues), [detectiveCase]);
  const bonus = useMemo(() => new Set(detectiveCase.solution.bonusClues), [detectiveCase]);

  const cards = useMemo(
    () => collectedClueIds.map((id) => clueMap.get(id)).filter(Boolean),
    [collectedClueIds, clueMap],
  ) as NonNullable<ReturnType<typeof clueMap.get>>[];
  const cardsKey = cards.map((c) => c.id).join(',');

  const positions = useMemo<CardPositions>(() => {
    const map: CardPositions = {};
    cards.forEach((c, i) => { const p = layoutFor(i); map[c.id] = { x: makeMutable(p.x), y: makeMutable(p.y) }; });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardsKey]);

  const pulse = useSharedValue(0);
  useEffect(() => { pulse.value = withRepeat(withTiming(1, { duration: 750 }), -1, true); }, [pulse]);

  // Canvas pan + pinch
  const cx = useSharedValue(0), cy = useSharedValue(0), scale = useSharedValue(1);
  const sx = useSharedValue(0), sy = useSharedValue(0), ss = useSharedValue(1);
  const panG = Gesture.Pan()
    .onBegin(() => { sx.value = cx.value; sy.value = cy.value; })
    .onUpdate((e) => { cx.value = sx.value + e.translationX; cy.value = sy.value + e.translationY; });
  const pinchG = Gesture.Pinch()
    .onBegin(() => { ss.value = scale.value; })
    .onUpdate((e) => { scale.value = Math.min(1.4, Math.max(0.6, ss.value * e.scale)); });
  const canvasGesture = Gesture.Simultaneous(panG, pinchG);
  const canvasStyle = useAnimatedStyle(() => ({ transform: [{ translateX: cx.value }, { translateY: cy.value }, { scale: scale.value }] }));

  const isKey = useCallback((a: string, b: string) => required.has(a) && required.has(b), [required]);
  const importanceOf = (id: string): Importance => (required.has(id) ? 'crucial' : bonus.has(id) ? 'relevant' : 'logged');

  const [selected, setSelected] = useState<string | null>(null);
  const [breakthrough, setBreakthrough] = useState(false);

  const onTap = useCallback((id: string) => {
    setSelected((cur) => {
      if (cur === null) return id;
      if (cur === id) return null;
      addConnection(cur, id);
      if (isKey(cur, id)) {
        if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setBreakthrough(true);
        setTimeout(() => setBreakthrough(false), 1600);
      }
      return null;
    });
  }, [addConnection, isKey, hapticsEnabled]);

  const keyPairsTotal = (required.size * (required.size - 1)) / 2;
  const keyLinks = connections.filter((c) => isKey(c.from, c.to)).length;

  return (
    <View style={styles.board}>
      {/* canvas */}
      <Animated.View style={[styles.canvas, canvasStyle]}>
        <GestureDetector gesture={canvasGesture}>
          <View style={styles.cork} />
        </GestureDetector>
        <ConnectionLayer connections={connections} positions={positions} isKey={isKey} pulse={pulse} />
        {cards.map((info, i) => {
          const pos = positions[info.id];
          if (!pos) return null;
          return (
            <ClueCard key={info.id} info={info} x={pos.x} y={pos.y} selected={selected === info.id} rotate={((i * 41) % 10) - 5} importance={importanceOf(info.id)} onTap={onTap} />
          );
        })}
      </Animated.View>

      {cards.length === 0 && (
        <View style={styles.empty} pointerEvents="none">
          <FontAwesome5 name="thumbtack" size={40} color="rgba(255,255,255,0.25)" />
          <Text style={styles.emptyText}>No evidence pinned yet. Investigate the devices and hold anything suspicious to pin it here.</Text>
        </View>
      )}

      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + spacing.xs }]}>
        <Pressable onPress={onExit} hitSlop={10}><FontAwesome5 name="arrow-left" size={18} color={colors.text} /></Pressable>
        <Text style={styles.title}>CORKBOARD</Text>
        <View style={styles.linksBlock}>
          <Text style={styles.linksLabel}>CONNECTIONS</Text>
          <Text style={styles.links}>LINKS <Text style={{ color: colors.accent }}>{keyLinks}/{keyPairsTotal || '—'}</Text></Text>
        </View>
      </View>

      <View style={[styles.dragHint]} pointerEvents="none"><Text style={styles.dragHintText}>drag the board to move · pinch to zoom</Text></View>

      {selected && (
        <View style={styles.hintBar} pointerEvents="none"><Text style={styles.hintText}>Tap another card to link · tap it again to cancel</Text></View>
      )}
      {breakthrough && (
        <View pointerEvents="none" style={styles.breakWrap}>
          <Text style={styles.breakText}>🔴 BREAKTHROUGH</Text>
          <Text style={styles.breakSub}>Key evidence connected</Text>
        </View>
      )}

      <View style={[styles.bottomBar, { paddingBottom: bottomInset || spacing.sm }]}>
        <View style={styles.bottomBtn}><FontAwesome5 name="box" size={16} color={colors.textMuted} /><Text style={styles.bottomLabel}>INVENTORY</Text></View>
        <View style={[styles.fab, selected && styles.fabActive]}><FontAwesome5 name="link" size={20} color="#0A0A0F" /></View>
        <View style={styles.bottomBtn}><FontAwesome5 name="search" size={16} color={colors.textMuted} /><Text style={styles.bottomLabel}>INSPECT</Text></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, backgroundColor: '#171009', overflow: 'hidden' },
  canvas: { position: 'absolute', width: CANVAS_W, height: CANVAS_H, top: 0, left: 0 },
  cork: { ...StyleSheet.absoluteFillObject, backgroundColor: '#241a10' },
  empty: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
  emptyText: { color: '#cabfa3', fontFamily: fonts.mono, fontSize: 14, textAlign: 'center', lineHeight: 21 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: 'rgba(10,8,6,0.82)' },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 2 },
  linksBlock: { alignItems: 'flex-end' },
  linksLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textMuted, letterSpacing: 1 },
  links: { fontFamily: fonts.display, fontSize: 16, color: colors.text, letterSpacing: 1 },
  dragHint: { position: 'absolute', top: '50%', alignSelf: 'center' },
  dragHintText: { color: 'rgba(255,255,255,0.12)', fontFamily: fonts.mono, fontSize: 12 },
  hintBar: { position: 'absolute', bottom: 90, alignSelf: 'center', backgroundColor: 'rgba(10,10,15,0.9)', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 999 },
  hintText: { color: colors.text, fontFamily: fonts.mono, fontSize: 12 },
  breakWrap: { position: 'absolute', top: '42%', alignSelf: 'center', alignItems: 'center', backgroundColor: 'rgba(10,10,15,0.92)', paddingHorizontal: spacing.xxl, paddingVertical: spacing.lg, borderRadius: 12, borderWidth: 1, borderColor: colors.stampRed },
  breakText: { color: colors.stampRed, fontFamily: fonts.display, fontSize: 24, letterSpacing: 1 },
  breakSub: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 13, marginTop: 4 },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: 'rgba(10,8,6,0.92)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', paddingTop: spacing.sm },
  bottomBtn: { alignItems: 'center', gap: 4, width: 90 },
  bottomLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textMuted, letterSpacing: 1 },
  fab: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center', marginTop: -24, borderWidth: 3, borderColor: '#171009' },
  fabActive: { backgroundColor: colors.accent },
});
