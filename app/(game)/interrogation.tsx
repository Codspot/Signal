import { FontAwesome5 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAsset } from '../../src/assets/registry';
import { askSuspect, type AiTurn } from '../../src/services/ai';
import { getCaseById } from '../../src/data/cases';
import { extractClues, type ClueInfo } from '../../src/data/clues';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { useGameStore } from '../../src/stores/gameStore';
import { EXTEND_COST, useInterrogationStore, type SavedLine } from '../../src/stores/interrogationStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, radius, spacing } from '../../src/theme';

type Line = SavedLine;
const fmt = (ms: number) => { const m = Math.floor(ms / 60000); const s = Math.floor((ms % 60000) / 1000); return `${m}:${String(s).padStart(2, '0')}`; };

export default function InterrogationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const detectiveCase = activeCaseId ? getCaseById(activeCaseId) : undefined;

  const hasClue = useEvidenceStore((s) => s.hasClue);
  const collectedClueIds = useEvidenceStore((s) => s.collectedClueIds);
  const catchLie = useEvidenceStore((s) => s.catchLie);
  const liesCaught = useEvidenceStore((s) => s.liesCaught);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const spendCoins = usePlayerStore((s) => s.spendCoins);

  const setTranscript = useInterrogationStore((s) => s.setTranscript);
  const openWindow = useInterrogationStore((s) => s.openWindow);
  const extendWindow = useInterrogationStore((s) => s.extendWindow);

  const suspects = useMemo(() => (detectiveCase ? detectiveCase.characters.suspects : []), [detectiveCase]);
  const [suspectId, setSuspectId] = useState<string | null>(suspects[0]?.id ?? null);
  const [log, setLog] = useState<Line[]>([]);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const [presented, setPresented] = useState<Set<string>>(new Set());
  const [attached, setAttached] = useState<ClueInfo | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [expired, setExpired] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const lawyerShown = useRef(false);

  const key = `${activeCaseId}:${suspectId}`;
  const endsAt = useInterrogationStore((s) => (suspectId ? s.windowEndsAt[key] : undefined));

  const clueMap = useMemo(() => (detectiveCase ? extractClues(detectiveCase) : new Map<string, ClueInfo>()), [detectiveCase]);
  const evidence = useMemo(() => collectedClueIds.map((id) => clueMap.get(id)).filter(Boolean) as ClueInfo[], [collectedClueIds, clueMap]);

  // load transcript + open the interview window when a suspect is selected
  useEffect(() => {
    if (!suspectId) return;
    const saved = useInterrogationStore.getState().getTranscript(key);
    setLog(saved ?? []);
    setAsked(new Set((saved ?? []).filter((l) => l.speaker === 'you').map((l) => l.text)));
    setPresented(new Set());
    lawyerShown.current = false;
    openWindow(key);
    setExpired(useInterrogationStore.getState().msLeft(key) <= 0);
  }, [suspectId, key, openWindow]);

  if (!detectiveCase || !suspectId) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>No one to question yet.</Text>
        <Pressable onPress={() => router.back()}><Text style={styles.link}>Back</Text></Pressable>
      </View>
    );
  }

  const suspect = suspects.find((s) => s.id === suspectId)!;
  const script = detectiveCase.interrogation[suspectId] ?? {
    opening: `${suspect.name} settles into the chair, wary. "Let's get this over with, Detective."`,
    questions: [] as { id: string; text: string; answer: string; isLie?: boolean; lieExposedBy?: string; lieReveal?: string }[],
  };
  const portrait = getAsset(suspect.photo);
  const opening: Line[] = [
    { speaker: 'narrator', text: `INTERROGATION ROOM 4 · The recorder light is red. ${suspect.name} sits across the steel table. You have a window before counsel arrives — make it count.` },
    { speaker: 'suspect', text: script.opening },
  ];
  const dialogue: Line[] = log.length ? log : opening;
  const bpm = 78 + liesCaught.length * 14 + (sending ? 6 : 0);
  const cannedLeft = script.questions.filter((q) => !asked.has(q.text));

  const persist = (lines: Line[]) => { setLog(lines); setTranscript(key, lines); };
  const scrollDown = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

  // the lawyer arrives when the window closes
  useEffect(() => {
    if (expired && !lawyerShown.current && log.length) {
      lawyerShown.current = true;
      persist([...log, { speaker: 'narrator', text: `The door opens. A sharp-suited lawyer steps in: "That's enough, Detective. My client is done here."` }]);
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      scrollDown();
    }
  }, [expired]);

  const exposeLie = (clueId: string) => {
    const q = script.questions.find((qq) => qq.lieExposedBy === clueId);
    if (q && hasClue(clueId)) {
      catchLie(q.id);
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return q;
    }
    return null;
  };

  const askCanned = (q: typeof script.questions[number]) => {
    if (expired || sending) return;
    const base = log.length ? log : dialogue;
    // 1) the question lands immediately …
    const withYou: Line[] = [...base, { speaker: 'you', text: q.text }];
    persist(withYou);
    setAsked((a) => new Set(a).add(q.text));
    // 2) … then the suspect "thinks" (typing bubble) before answering, so a
    //    scripted reply feels like a live response, not an instant paste.
    setSending(true);
    scrollDown();
    const think = 650 + Math.min(q.answer.length * 12, 1100);
    setTimeout(() => {
      persist([...withYou, { speaker: 'suspect', text: q.answer }]);
      setSending(false);
      if (hapticsEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      scrollDown();
    }, think);
  };

  const send = async (userLine: Line, aiText: string, forceClueId?: string) => {
    if (sending || expired) return;
    const base = log.length ? log : dialogue;
    const history: AiTurn[] = base.filter((l) => l.speaker !== 'narrator').map((l) => ({ role: l.speaker === 'you' ? 'user' : 'assistant', text: l.text }));
    const withUser = [...base, userLine];
    persist(withUser);
    scrollDown();
    setSending(true);
    try {
      const res = await askSuspect(detectiveCase, suspect, collectedClueIds, history, aiText);
      let lie = res.rattled;
      if (res.exposedClueId && exposeLie(res.exposedClueId)) lie = true;
      if (forceClueId && exposeLie(forceClueId)) lie = true;
      persist([...withUser, { speaker: 'suspect', text: res.reply, lie }]);
    } catch {
      const fb = forceClueId ? script.questions.find((qq) => qq.lieExposedBy === forceClueId) : undefined;
      if (fb) {
        const exposed = exposeLie(forceClueId!);
        persist([...withUser, { speaker: 'suspect', text: fb.answer, lie: !!exposed }, ...(exposed ? [{ speaker: 'suspect' as const, text: fb.lieReveal ?? '', lie: true }] : [])]);
      } else {
        persist([...withUser, { speaker: 'suspect', text: '…I have nothing more to say about that.' }]);
      }
    } finally { setSending(false); scrollDown(); }
  };

  const onSend = () => {
    if (sending || expired) return;
    const text = input.trim();
    if (attached) {
      const clue = attached;
      setPresented((p) => new Set(p).add(clue.id));
      setAttached(null); setInput('');
      const userLine: Line = { speaker: 'you', text: text || 'Explain this.', imageKey: clue.image, evidenceLabel: clue.label };
      send(userLine, `I'm showing you a piece of evidence — ${clue.label}.${text ? ` ${text}` : ' Explain yourself.'}`, clue.id);
    } else {
      if (!text) return;
      setInput('');
      send({ speaker: 'you', text }, text);
    }
  };

  const holdOffLawyer = () => {
    if (!spendCoins(EXTEND_COST)) { router.push('/(game)/coins'); return; }
    extendWindow(key);
    setExpired(false);
    lawyerShown.current = false;
    if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    persist([...log, { speaker: 'narrator', text: `You lean across the table with the warrant. The lawyer hesitates — you've bought a few more minutes.` }]);
    scrollDown();
  };

  return (
    <View style={styles.screen}>
      {/* Portrait header */}
      <View style={styles.portraitWrap}>
        {portrait ? <Image source={portrait} style={styles.portrait} resizeMode="cover" /> : <View style={[styles.portrait, styles.portraitFallback]}><FontAwesome5 name="user-secret" size={64} color={colors.surfaceHigh} /></View>}
        <View style={styles.scrim} />
        <View style={[styles.topBar, { paddingTop: insets.top + spacing.xs }]}>
          <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back"><FontAwesome5 name="chevron-left" size={18} color="#fff" /></Pressable>
          <View style={styles.rec}><View style={styles.recDot} /><Text style={styles.recText}>REC</Text></View>
        </View>
        <View style={styles.nameBlock}>
          <Text style={styles.relation}>{suspect.relation.toUpperCase()}</Text>
          <Text style={styles.name} numberOfLines={1}>{suspect.name}</Text>
          <Text style={styles.loc}>LOC: INTERROGATION RM 4</Text>
        </View>
        <View style={styles.vitals}>
          <InterviewTimer endsAt={endsAt} onExpire={() => setExpired(true)} />
          <View style={styles.vital}><FontAwesome5 name="heartbeat" size={11} color={colors.stampRed} /><Text style={styles.vitalText}>{bpm} BPM</Text></View>
        </View>
      </View>

      {/* suspect tabs */}
      {suspects.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}>
          {suspects.map((s) => (
            <Pressable key={s.id} onPress={() => setSuspectId(s.id)} style={[styles.tab, s.id === suspectId && styles.tabActive]}>
              <Text style={[styles.tabText, s.id === suspectId && styles.tabTextActive]}>{s.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* Transcript */}
      <ScrollView ref={scrollRef} style={styles.transcript} contentContainerStyle={styles.transcriptBody} onContentSizeChange={scrollDown}>
        {dialogue.map((l, i) => l.speaker === 'narrator' ? (
          <Animated.View key={i} entering={FadeInDown.duration(200)} style={styles.narratorRow}>
            <Text style={styles.narrator}>{l.text}</Text>
          </Animated.View>
        ) : (
          <Animated.View key={i} entering={FadeInDown.duration(200)} style={[styles.row, l.speaker === 'you' ? styles.rowYou : styles.rowThem]}>
            <View style={[styles.bubble, l.speaker === 'you' ? styles.bubbleYou : styles.bubbleThem]}>
              {l.evidenceLabel && (<View style={styles.evTag}><FontAwesome5 name="paperclip" size={9} color="#1a1208" /><Text style={styles.evTagText}>EVIDENCE</Text></View>)}
              {l.imageKey && getAsset(l.imageKey) && <Image source={getAsset(l.imageKey)!} style={styles.bubbleImage} resizeMode="cover" />}
              <Text style={[styles.bubbleText, l.speaker === 'you' ? styles.bubbleTextYou : styles.bubbleTextThem]}>{l.text}</Text>
            </View>
          </Animated.View>
        ))}
        {sending && <View style={[styles.row, styles.rowThem]}><View style={[styles.bubble, styles.bubbleThem]}><ActivityIndicator color={colors.textMuted} size="small" /></View></View>}
      </ScrollView>

      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={0}>
        <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.sm }]}>
          {/* Lawyer arrived → hold-off (spend coins) */}
          {expired ? (
            <Pressable onPress={holdOffLawyer} style={styles.holdBtn}>
              <FontAwesome5 name="user-clock" size={14} color="#0A0A0F" />
              <Text style={styles.holdText}>HOLD OFF COUNSEL · +2:00</Text>
              <View style={styles.holdCoin}><Text style={styles.holdCoinText}>{EXTEND_COST} 🪙</Text></View>
            </Pressable>
          ) : (
            <>
              {/* Free canned questions (hidden while composing an evidence question) */}
              {!attached && cannedLeft.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cannedRow}>
                  {cannedLeft.map((q) => (
                    <Pressable key={q.id} disabled={sending} onPress={() => askCanned(q)} style={[styles.cannedChip, sending && styles.cannedChipOff]}>
                      <FontAwesome5 name="comment-dots" size={10} color={colors.accent} />
                      <Text style={styles.cannedText} numberOfLines={1}>{q.text}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              {/* Present evidence */}
              {!attached && evidence.length > 0 && (
                <View style={styles.presentRow}>
                  <Text style={styles.presentLabel}>PRESENT EVIDENCE</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.evidenceRow}>
                    {evidence.map((c) => (
                      <Pressable key={c.id} disabled={sending} onPress={() => setAttached(c)} style={[styles.evCard, presented.has(c.id) && styles.evCardUsed]}>
                        <Text style={styles.evIcon}>{c.icon}</Text>
                        <Text style={styles.evText} numberOfLines={2}>{c.source}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}
              {attached && (
                <View style={styles.attachBar}>
                  {attached.image && getAsset(attached.image) ? <Image source={getAsset(attached.image)!} style={styles.attachThumb} resizeMode="cover" /> : <View style={styles.attachThumb}><Text style={{ fontSize: 18 }}>{attached.icon}</Text></View>}
                  <View style={{ flex: 1 }}><Text style={styles.attachLabel}>PRESENTING EVIDENCE</Text><Text style={styles.attachText} numberOfLines={1}>{attached.label}</Text></View>
                  <Pressable onPress={() => setAttached(null)} hitSlop={8} accessibilityLabel="Remove evidence"><FontAwesome5 name="times-circle" size={18} color={colors.textMuted} /></Pressable>
                </View>
              )}
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input} value={input} onChangeText={setInput}
                  placeholder="Press him — ask anything…"
                  placeholderTextColor={colors.textFaint} editable={!sending}
                  onSubmitEditing={onSend} returnKeyType="send" multiline
                />
                <Pressable onPress={onSend} disabled={sending || (!input.trim() && !attached)} style={[styles.send, (sending || (!input.trim() && !attached)) && styles.sendOff]} accessibilityLabel="Send">
                  <FontAwesome5 name={attached ? 'folder-plus' : 'paper-plane'} size={15} color="#0A0A0F" />
                </Pressable>
              </View>
            </>
          )}
          <Pressable onPress={() => router.push('/(game)/accusation')}><Text style={styles.accuse}>Ready to accuse? →</Text></Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Self-contained countdown chip. Ticks internally so the interrogation screen
 *  (and your text input) never re-render every second — that was the "vibration". */
function InterviewTimer({ endsAt, onExpire }: { endsAt?: number; onExpire: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, (endsAt ?? 0) - Date.now()));
  const fired = useRef(false);
  useEffect(() => {
    fired.current = false;
    const tick = () => {
      const l = Math.max(0, (endsAt ?? 0) - Date.now());
      setLeft(l);
      if (l <= 0 && endsAt !== undefined && !fired.current) { fired.current = true; onExpire(); }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  const out = endsAt !== undefined && left <= 0;
  return (
    <View style={[styles.vital, left < 60000 && !out && styles.vitalLow, out && styles.vitalOut]}>
      <FontAwesome5 name={out ? 'user-tie' : 'clock'} size={11} color={out ? colors.stampRed : left < 60000 ? colors.stampRed : colors.accent} />
      <Text style={styles.vitalText}>{out ? 'COUNSEL IN' : fmt(left)}</Text>
    </View>
  );
}

const PH = 320;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontFamily: fonts.mono },
  link: { color: colors.accent, fontFamily: fonts.monoBold },
  portraitWrap: { height: PH, backgroundColor: '#000' },
  portrait: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  portraitFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  scrim: { ...StyleSheet.absoluteFillObject, borderBottomWidth: PH, borderBottomColor: 'rgba(10,10,15,0.6)' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  recDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.stampRed },
  recText: { fontFamily: fonts.display, fontSize: 14, color: '#fff', letterSpacing: 2 },
  nameBlock: { position: 'absolute', left: spacing.lg, bottom: spacing.md, right: 120 },
  relation: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 2 },
  name: { fontFamily: fonts.display, fontSize: 32, color: '#fff', letterSpacing: 1, lineHeight: 34 },
  loc: { fontFamily: fonts.mono, fontSize: 10, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, marginTop: 2 },
  vitals: { position: 'absolute', right: spacing.lg, bottom: spacing.md, gap: 6, alignItems: 'flex-end' },
  vital: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(20,20,25,0.85)', borderWidth: 1, borderColor: colors.border, borderRadius: 4, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  vitalLow: { borderColor: colors.stampRed },
  vitalOut: { borderColor: colors.stampRed, backgroundColor: 'rgba(60,20,20,0.9)' },
  vitalText: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.text, letterSpacing: 1 },
  tabsScroll: { flexGrow: 0 },
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  tab: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  tabActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  tabText: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted },
  tabTextActive: { color: colors.accent },
  transcript: { flex: 1 },
  transcriptBody: { padding: spacing.lg, gap: spacing.md },
  narratorRow: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
  narrator: { fontFamily: fonts.mono, fontStyle: 'italic', fontSize: 11, lineHeight: 16, color: colors.textFaint, textAlign: 'center', letterSpacing: 0.3 },
  row: { flexDirection: 'row' },
  rowYou: { justifyContent: 'flex-end' },
  rowThem: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '85%', borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  bubbleYou: { backgroundColor: colors.accent, borderBottomRightRadius: 3 },
  bubbleThem: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 3 },
  bubbleText: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19 },
  bubbleTextYou: { color: '#1a1208', fontFamily: fonts.monoBold },
  bubbleTextThem: { color: colors.text },
  bubbleImage: { width: 200, height: 150, borderRadius: 6, marginBottom: 6, backgroundColor: '#000' },
  evTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  evTagText: { fontFamily: fonts.monoBold, fontSize: 9, color: '#1a1208', letterSpacing: 1 },
  attachBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.accentDim, borderRadius: 8 },
  attachThumb: { width: 44, height: 44, borderRadius: 6, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  attachLabel: { fontFamily: fonts.monoBold, fontSize: 9, color: colors.accent, letterSpacing: 1 },
  attachText: { fontFamily: fonts.mono, fontSize: 12, color: colors.text, marginTop: 1 },
  dock: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg, paddingTop: spacing.sm, gap: spacing.sm },
  cannedRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: 2 },
  cannedChip: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: 240, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  cannedChipOff: { opacity: 0.5 },
  cannedText: { fontFamily: fonts.mono, fontSize: 12, color: colors.text },
  presentRow: { gap: 6 },
  presentLabel: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.textMuted, letterSpacing: 2, paddingHorizontal: spacing.lg },
  evidenceRow: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  evCard: { width: 84, backgroundColor: colors.paper, borderRadius: 3, padding: spacing.sm, alignItems: 'center', gap: 4 },
  evCardUsed: { opacity: 0.5 },
  evIcon: { fontSize: 18 },
  evText: { fontFamily: fonts.monoBold, fontSize: 9, color: colors.ink, letterSpacing: 0.5, textAlign: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, paddingHorizontal: spacing.lg },
  input: { flex: 1, minHeight: 44, maxHeight: 110, backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, color: colors.text, fontFamily: fonts.mono, fontSize: 13 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  sendOff: { opacity: 0.5 },
  holdBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginHorizontal: spacing.lg, backgroundColor: colors.accent, borderRadius: 8, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  holdText: { fontFamily: fonts.display, fontSize: 15, color: '#0A0A0F', letterSpacing: 1 },
  holdCoin: { backgroundColor: 'rgba(10,10,15,0.18)', borderRadius: 999, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  holdCoinText: { fontFamily: fonts.monoBold, fontSize: 12, color: '#0A0A0F' },
  accuse: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
