import { FontAwesome5 } from '@expo/vector-icons';
import { Canvas, Line, vec } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Dimensions, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { makeMutable, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { getAsset } from '../../assets/registry';
import type { ClueInfo } from '../../data/clues';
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

const STAMP_COLOR: Record<Importance, string> = { crucial: colors.stampRed, relevant: colors.stampYellow, logged: colors.stampBlue };
const STAMP_LABEL: Record<Importance, string> = { crucial: 'CRUCIAL', relevant: 'RELEVANT', logged: 'LOGGED' };

export function EvidenceBoard({ detectiveCase, topInset, bottomInset, onExit }: Props) {
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const connections = useEvidenceStore((s) => s.connections);
  const addConnection = useEvidenceStore((s) => s.addConnection);
  const removeConnection = useEvidenceStore((s) => s.removeConnection);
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

  const [linkToast, setLinkToast] = useState(false);
  const [openClue, setOpenClue] = useState<ClueInfo | null>(null);
  const [fullImage, setFullImage] = useState(false);
  const [breakthrough, setBreakthrough] = useState(false);

  // stringing a connection from a pin
  const [stringFrom, setStringFrom] = useState<string | null>(null);
  const lineFromX = useSharedValue(0), lineFromY = useSharedValue(0);
  const lineToX = useSharedValue(0), lineToY = useSharedValue(0);

  const onOpen = useCallback((id: string) => {
    const info = clueMap.get(id);
    if (info) { setFullImage(false); setOpenClue(info); }
  }, [clueMap]);

  const onStringStart = useCallback((id: string) => {
    const p = positions[id];
    if (!p) return;
    lineFromX.value = p.x.value + CARD_W / 2;
    lineFromY.value = p.y.value;
    lineToX.value = lineFromX.value;
    lineToY.value = lineFromY.value;
    setStringFrom(id);
  }, [positions, lineFromX, lineFromY, lineToX, lineToY]);

  const onStringEnd = useCallback((absX: number, absY: number) => {
    const from = stringFrom;
    setStringFrom(null);
    if (!from) return;
    const canvasX = (absX - cx.value) / scale.value;
    const canvasY = (absY - cy.value) / scale.value;
    // pick the NEAREST card whose rect contains the drop point (not first-match,
    // which links the wrong card when cards overlap/rotate)
    let hit: string | null = null;
    let best = Infinity;
    for (const id of Object.keys(positions)) {
      if (id === from) continue;
      const p = positions[id];
      if (canvasX >= p.x.value && canvasX <= p.x.value + CARD_W && canvasY >= p.y.value && canvasY <= p.y.value + CARD_H) {
        const dx = canvasX - (p.x.value + CARD_W / 2);
        const dy = canvasY - (p.y.value + CARD_H / 2);
        const d = dx * dx + dy * dy;
        if (d < best) { best = d; hit = id; }
      }
    }
    if (!hit) return;
    const existed = connections.some((c) => (c.from === from && c.to === hit) || (c.from === hit && c.to === from));
    addConnection(from, hit);
    if (isKey(from, hit)) {
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setBreakthrough(true);
      setTimeout(() => setBreakthrough(false), 1600);
    } else if (!existed) {
      if (hapticsEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setLinkToast(true);
      setTimeout(() => setLinkToast(false), 1300);
    }
  }, [stringFrom, positions, cx, cy, scale, addConnection, isKey, hapticsEnabled, connections]);

  const keyPairsTotal = (required.size * (required.size - 1)) / 2;
  const keyLinks = connections.filter((c) => isKey(c.from, c.to)).length;

  const p1 = useDerivedValue(() => vec(lineFromX.value, lineFromY.value));
  const p2 = useDerivedValue(() => vec(lineToX.value, lineToY.value));

  const openImg = openClue ? getAsset(openClue.image) : null;
  const openImp = openClue ? importanceOf(openClue.id) : 'logged';

  return (
    <View style={styles.board}>
      <Animated.View style={[styles.canvas, canvasStyle]}>
        <GestureDetector gesture={canvasGesture}>
          <View style={styles.cork} />
        </GestureDetector>
        <ConnectionLayer connections={connections} positions={positions} isKey={isKey} pulse={pulse} />
        {/* live string being dragged from a pin */}
        {stringFrom && (
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            <Line p1={p1} p2={p2} color={colors.accent} style="stroke" strokeWidth={2.5} />
          </Canvas>
        )}
        {cards.map((info, i) => {
          const pos = positions[info.id];
          if (!pos) return null;
          return (
            <ClueCard
              key={info.id}
              info={info}
              x={pos.x}
              y={pos.y}
              rotate={((i * 41) % 10) - 5}
              importance={importanceOf(info.id)}
              onOpen={onOpen}
              onStringStart={onStringStart}
              onStringEnd={onStringEnd}
              sourceActive={stringFrom === info.id}
              cx={cx} cy={cy} scale={scale} lineToX={lineToX} lineToY={lineToY}
            />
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

      <View style={styles.dragHint} pointerEvents="none">
        <Text style={styles.dragHintText}>{stringFrom ? 'drag to another card to connect' : 'tap a card to inspect · drag the red pin to connect'}</Text>
      </View>

      {breakthrough && (
        <View pointerEvents="none" style={styles.breakWrap}>
          <Text style={styles.breakText}>🔴 BREAKTHROUGH</Text>
          <Text style={styles.breakSub}>Key evidence connected</Text>
        </View>
      )}

      {linkToast && !breakthrough && (
        <View pointerEvents="none" style={styles.linkToast}>
          <FontAwesome5 name="link" size={11} color={colors.text} />
          <Text style={styles.linkToastText}>EVIDENCE LINKED</Text>
        </View>
      )}

      {/* ── Evidence detail modal ── */}
      <Modal visible={!!openClue} transparent animationType="fade" onRequestClose={() => setOpenClue(null)} statusBarTranslucent>
        <Pressable style={styles.modalBackdrop} onPress={() => setOpenClue(null)}>
          <Pressable style={styles.detailCard} onPress={() => {}}>
            {openClue && (
              <>
                <View style={styles.detailHead}>
                  <Text style={styles.detailLabel} numberOfLines={2}>{openClue.icon} {openClue.label}</Text>
                  <View style={[styles.detailStamp, { borderColor: STAMP_COLOR[openImp] }]}>
                    <Text style={[styles.detailStampText, { color: STAMP_COLOR[openImp] }]}>{STAMP_LABEL[openImp]}</Text>
                  </View>
                </View>
                <Text style={styles.detailSource}>SOURCE · {openClue.source}</Text>
                {openImg && (
                  <Pressable style={styles.detailImgWrap} onPress={() => setFullImage(true)}>
                    <Image source={openImg} style={styles.detailImg} resizeMode="cover" />
                    <View style={styles.expandChip}><FontAwesome5 name="expand" size={11} color="#fff" /><Text style={styles.expandText}>FULL SCREEN</Text></View>
                  </Pressable>
                )}
                {(() => {
                  const links = connections.filter((c) => c.from === openClue.id || c.to === openClue.id);
                  if (!links.length) return null;
                  return (
                    <View style={styles.linksList}>
                      <Text style={styles.linksListLabel}>CONNECTED TO</Text>
                      {links.map((c, i) => {
                        const otherId = c.from === openClue.id ? c.to : c.from;
                        const other = clueMap.get(otherId);
                        return (
                          <View key={i} style={styles.linkRow}>
                            <Text style={styles.linkRowText} numberOfLines={1}>{other?.label ?? otherId}</Text>
                            <Pressable onPress={() => removeConnection(c.from, c.to)} hitSlop={8} accessibilityLabel="Remove connection">
                              <FontAwesome5 name="unlink" size={13} color={colors.stampRed} />
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  );
                })()}
                <Pressable style={styles.closeBtn} onPress={() => setOpenClue(null)}>
                  <Text style={styles.closeBtnText}>CLOSE</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Fullscreen image ── */}
      <Modal visible={fullImage && !!openImg} transparent animationType="fade" onRequestClose={() => setFullImage(false)} statusBarTranslucent>
        <Pressable style={styles.fullWrap} onPress={() => setFullImage(false)}>
          {openImg && <Image source={openImg} style={styles.fullImg} resizeMode="contain" />}
          <View style={styles.fullClose}><FontAwesome5 name="times" size={20} color="#fff" /></View>
        </Pressable>
      </Modal>

      <View style={[styles.bottomBar, { paddingBottom: bottomInset || spacing.sm }]}>
        <View style={styles.bottomBtn}><FontAwesome5 name="thumbtack" size={16} color={colors.textMuted} /><Text style={styles.bottomLabel}>{cards.length} PINNED</Text></View>
        <View style={styles.fab}><FontAwesome5 name="link" size={20} color="#0A0A0F" /></View>
        <View style={styles.bottomBtn}><FontAwesome5 name="project-diagram" size={16} color={colors.textMuted} /><Text style={styles.bottomLabel}>{connections.length} LINKS</Text></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, backgroundColor: '#171009', overflow: 'hidden' },
  // top-left transform origin → screen↔canvas mapping in the pin-drag hit-test
  // ((abs - cx) / scale) stays exact at every zoom level (RN 0.81 supports this).
  canvas: { position: 'absolute', width: CANVAS_W, height: CANVAS_H, top: 0, left: 0, transformOrigin: 'left top' },
  cork: { ...StyleSheet.absoluteFillObject, backgroundColor: '#241a10' },
  empty: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
  emptyText: { color: '#cabfa3', fontFamily: fonts.mono, fontSize: 14, textAlign: 'center', lineHeight: 21 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: 'rgba(10,8,6,0.82)' },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.text, letterSpacing: 2 },
  linksBlock: { alignItems: 'flex-end' },
  linksLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textMuted, letterSpacing: 1 },
  links: { fontFamily: fonts.display, fontSize: 16, color: colors.text, letterSpacing: 1 },
  dragHint: { position: 'absolute', bottom: 92, alignSelf: 'center', backgroundColor: 'rgba(10,10,15,0.7)', paddingHorizontal: spacing.lg, paddingVertical: 6, borderRadius: 999 },
  dragHintText: { color: 'rgba(255,255,255,0.6)', fontFamily: fonts.mono, fontSize: 11 },
  breakWrap: { position: 'absolute', top: '42%', alignSelf: 'center', alignItems: 'center', backgroundColor: 'rgba(10,10,15,0.92)', paddingHorizontal: spacing.xxl, paddingVertical: spacing.lg, borderRadius: 12, borderWidth: 1, borderColor: colors.stampRed },
  breakText: { color: colors.stampRed, fontFamily: fonts.display, fontSize: 24, letterSpacing: 1 },
  breakSub: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 13, marginTop: 4 },

  // detail modal
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  detailCard: { width: '100%', maxWidth: 360, backgroundColor: '#ECE4CE', borderRadius: 6, padding: spacing.lg, gap: spacing.md },
  detailHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
  detailLabel: { flex: 1, color: '#1a1308', fontFamily: fonts.monoBold, fontSize: 16, lineHeight: 21 },
  detailStamp: { borderWidth: 1.5, borderRadius: 2, paddingHorizontal: 5, paddingVertical: 1, transform: [{ rotate: '-4deg' }] },
  detailStampText: { fontFamily: fonts.display, fontSize: 10, letterSpacing: 1 },
  detailSource: { color: '#6b6453', fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1 },
  linksList: { gap: 6, borderTopWidth: 1, borderTopColor: '#cabfa0', paddingTop: spacing.sm },
  linksListLabel: { fontFamily: fonts.monoBold, fontSize: 9, color: '#6b6453', letterSpacing: 2 },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  linkRowText: { flex: 1, fontFamily: fonts.mono, fontSize: 12, color: '#1a1308' },
  linkToast: { position: 'absolute', bottom: 140, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(10,10,15,0.92)', borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  linkToastText: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.text, letterSpacing: 1 },
  detailImgWrap: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#111', borderRadius: 3, overflow: 'hidden' },
  detailImg: { width: '100%', height: '100%' },
  expandChip: { position: 'absolute', bottom: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  expandText: { color: '#fff', fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1 },
  closeBtn: { alignSelf: 'flex-end', backgroundColor: '#1a1308', borderRadius: 4, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  closeBtnText: { color: '#ECE4CE', fontFamily: fonts.display, fontSize: 14, letterSpacing: 1 },

  // fullscreen image
  fullWrap: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  fullImg: { width: '100%', height: '100%' },
  fullClose: { position: 'absolute', top: 44, right: 20, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(40,40,45,0.7)', alignItems: 'center', justifyContent: 'center' },

  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: 'rgba(10,8,6,0.92)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', paddingTop: spacing.sm },
  bottomBtn: { alignItems: 'center', gap: 4, width: 90 },
  bottomLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textMuted, letterSpacing: 1 },
  fab: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: -24, borderWidth: 3, borderColor: '#171009' },
});
