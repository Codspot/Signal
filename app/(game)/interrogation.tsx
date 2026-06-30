import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View, type ImageSourcePropType,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAsset } from '../../src/assets/registry';
import { getCaseById } from '../../src/data/cases';
import { extractClues, type ClueInfo } from '../../src/data/clues';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { useGameStore } from '../../src/stores/gameStore';
import { askSuspect, hasApiKey, type AiTurn } from '../../src/services/ai';
import { colors, fonts, radius, spacing } from '../../src/theme';

type Line = { speaker: 'you' | 'suspect' | 'narrator'; text: string; lie?: boolean; image?: ImageSourcePropType; evidenceLabel?: string };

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

  const suspects = useMemo(
    () => detectiveCase ? detectiveCase.characters.suspects.filter((s) => detectiveCase.interrogation[s.id]) : [],
    [detectiveCase],
  );
  const [suspectId, setSuspectId] = useState<string | null>(suspects[0]?.id ?? null);
  const [log, setLog] = useState<Line[]>([]);
  const [presented, setPresented] = useState<Set<string>>(new Set());
  const [attached, setAttached] = useState<ClueInfo | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const clueMap = useMemo(() => (detectiveCase ? extractClues(detectiveCase) : new Map<string, ClueInfo>()), [detectiveCase]);
  const evidence = useMemo(() => collectedClueIds.map((id) => clueMap.get(id)).filter(Boolean) as ClueInfo[], [collectedClueIds, clueMap]);

  if (!detectiveCase || !suspectId) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>No one to question yet.</Text>
        <Pressable onPress={() => router.back()}><Text style={styles.link}>Back</Text></Pressable>
      </View>
    );
  }

  const suspect = suspects.find((s) => s.id === suspectId)!;
  const script = detectiveCase.interrogation[suspectId];
  const portrait = getAsset(suspect.photo);
  const opening: Line[] = [
    { speaker: 'narrator', text: `INTERROGATION ROOM 4 · The recorder light is red. ${suspect.name} sits across the steel table, watching you.` },
    { speaker: 'suspect', text: script.opening },
  ];
  const dialogue: Line[] = log.length ? log : opening;
  const bpm = 78 + liesCaught.length * 14 + (sending ? 6 : 0);
  const scrollDown = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

  const exposeLie = (clueId: string) => {
    const q = script.questions.find((qq) => qq.lieExposedBy === clueId);
    if (q && hasClue(clueId)) {
      catchLie(q.id);
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return q;
    }
    return null;
  };

  const send = async (userLine: Line, aiText: string, forceClueId?: string) => {
    if (sending) return;
    const history: AiTurn[] = dialogue
      .filter((l) => l.speaker !== 'narrator')
      .map((l) => ({ role: l.speaker === 'you' ? 'user' : 'assistant', text: l.text }));
    setLog((prev) => [...(prev.length ? prev : dialogue), userLine]);
    scrollDown();
    setSending(true);
    try {
      const res = await askSuspect(detectiveCase, suspect, collectedClueIds, history, aiText);
      let lie = res.rattled;
      if (res.exposedClueId && exposeLie(res.exposedClueId)) lie = true;
      if (forceClueId && exposeLie(forceClueId)) lie = true;
      setLog((prev) => [...prev, { speaker: 'suspect', text: res.reply, lie }]);
    } catch {
      const fb = forceClueId ? script.questions.find((qq) => qq.lieExposedBy === forceClueId) : undefined;
      if (fb) {
        const exposed = exposeLie(forceClueId!);
        setLog((prev) => [...prev, { speaker: 'suspect', text: fb.answer, lie: !!exposed }, ...(exposed ? [{ speaker: 'suspect' as const, text: `${fb.lieReveal}`, lie: true }] : [])]);
      } else {
        setLog((prev) => [...prev, { speaker: 'suspect', text: '…I have nothing more to say about that.' }]);
      }
    } finally { setSending(false); scrollDown(); }
  };

  const onSend = () => {
    if (sending) return;
    const text = input.trim();
    if (attached) {
      const clue = attached;
      const image = clue.image ? getAsset(clue.image) ?? undefined : undefined;
      setPresented((p) => new Set(p).add(clue.id));
      setAttached(null);
      setInput('');
      const userLine: Line = { speaker: 'you', text: text || 'Explain this.', image, evidenceLabel: clue.label };
      const aiText = `I'm showing you a piece of evidence — ${clue.label}.${text ? ` ${text}` : ' Explain yourself.'}`;
      send(userLine, aiText, clue.id);
    } else {
      if (!text) return;
      setInput('');
      send({ speaker: 'you', text }, text);
    }
  };

  const present = (clue: ClueInfo) => setAttached(clue);

  return (
    <View style={styles.screen}>
      {/* Portrait header */}
      <View style={styles.portraitWrap}>
        {portrait ? <Image source={portrait} style={styles.portrait} resizeMode="cover" /> : <View style={[styles.portrait, styles.portraitFallback]}><FontAwesome5 name="user-secret" size={64} color={colors.surfaceHigh} /></View>}
        <View style={styles.scrim} />
        <View style={[styles.topBar, { paddingTop: insets.top + spacing.xs }]}>
          <Pressable onPress={() => router.back()} hitSlop={10}><FontAwesome5 name="chevron-left" size={18} color="#fff" /></Pressable>
          <View style={styles.rec}><View style={styles.recDot} /><Text style={styles.recText}>REC</Text></View>
        </View>
        <View style={styles.nameBlock}>
          <Text style={styles.relation}>{suspect.relation.toUpperCase()}</Text>
          <Text style={styles.name}>{suspect.name}</Text>
          <Text style={styles.loc}>LOC: INTERROGATION RM 4</Text>
        </View>
        <View style={styles.vitals}>
          <View style={styles.vital}><FontAwesome5 name="heartbeat" size={11} color={colors.stampRed} /><Text style={styles.vitalText}>{bpm} BPM</Text></View>
          <View style={styles.vital}><FontAwesome5 name="thermometer-half" size={11} color={colors.warning} /><Text style={styles.vitalText}>{liesCaught.length ? 'ELEVATED' : 'STEADY'}</Text></View>
        </View>
      </View>

      {/* suspect tabs */}
      {suspects.length > 1 && (
        <View style={styles.tabs}>
          {suspects.map((s) => (
            <Pressable key={s.id} onPress={() => { setSuspectId(s.id); setLog([]); setPresented(new Set()); }} style={[styles.tab, s.id === suspectId && styles.tabActive]}>
              <Text style={[styles.tabText, s.id === suspectId && styles.tabTextActive]}>{s.name}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Transcript */}
      <ScrollView ref={scrollRef} style={styles.transcript} contentContainerStyle={styles.transcriptBody} onContentSizeChange={scrollDown}>
        {dialogue.map((l, i) => l.speaker === 'narrator' ? (
          <Animated.View key={i} entering={FadeInDown.duration(200)} style={styles.narratorRow}>
            <Text style={styles.narrator}>{l.text}</Text>
          </Animated.View>
        ) : (
          <Animated.View key={i} entering={FadeInDown.duration(200)} style={[styles.row, l.speaker === 'you' ? styles.rowYou : styles.rowThem]}>
            {l.speaker === 'suspect' && l.lie && (
              <View style={styles.lieStamp}><Text style={styles.lieStampText}>LIE DETECTED</Text></View>
            )}
            <View style={[styles.bubble, l.speaker === 'you' ? styles.bubbleYou : styles.bubbleThem, l.lie && styles.bubbleLie]}>
              {l.evidenceLabel && (
                <View style={styles.evTag}><FontAwesome5 name="paperclip" size={9} color="#1a1208" /><Text style={styles.evTagText}>EVIDENCE</Text></View>
              )}
              {l.image && <Image source={l.image} style={styles.bubbleImage} resizeMode="cover" />}
              <Text style={[styles.bubbleText, l.speaker === 'you' ? styles.bubbleTextYou : styles.bubbleTextThem]}>{l.text}</Text>
            </View>
          </Animated.View>
        ))}
        {sending && <View style={[styles.row, styles.rowThem]}><View style={[styles.bubble, styles.bubbleThem]}><ActivityIndicator color={colors.textMuted} size="small" /></View></View>}
      </ScrollView>

      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={0}>
        <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.sm }]}>
          {evidence.length > 0 && (
            <View style={styles.presentRow}>
              <Text style={styles.presentLabel}>PRESENT EVIDENCE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.evidenceRow}>
                {evidence.map((c) => (
                  <Pressable key={c.id} disabled={sending} onPress={() => present(c)} style={[styles.evCard, presented.has(c.id) && styles.evCardUsed]}>
                    <Text style={styles.evIcon}>{c.icon}</Text>
                    <Text style={styles.evText} numberOfLines={2}>{c.source}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
          {attached && (
            <View style={styles.attachBar}>
              {attached.image && getAsset(attached.image) ? (
                <Image source={getAsset(attached.image)!} style={styles.attachThumb} resizeMode="cover" />
              ) : (
                <View style={styles.attachThumb}><Text style={{ fontSize: 18 }}>{attached.icon}</Text></View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.attachLabel}>PRESENTING EVIDENCE</Text>
                <Text style={styles.attachText} numberOfLines={1}>{attached.label}</Text>
              </View>
              <Pressable onPress={() => setAttached(null)} hitSlop={8}><FontAwesome5 name="times-circle" size={18} color={colors.textMuted} /></Pressable>
            </View>
          )}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input} value={input} onChangeText={setInput}
              placeholder={attached ? 'Add a question about this evidence… (optional)' : hasApiKey() ? 'Ask the suspect anything...' : 'Set a Gemini key to question'}
              placeholderTextColor={colors.textFaint} editable={!sending}
              onSubmitEditing={onSend} returnKeyType="send" multiline
            />
            <Pressable onPress={onSend} disabled={sending || (!input.trim() && !attached)} style={[styles.send, (sending || (!input.trim() && !attached)) && styles.sendOff]}>
              <FontAwesome5 name={attached ? 'folder-plus' : 'paper-plane'} size={15} color="#0A0A0F" />
            </Pressable>
          </View>
          <Pressable onPress={() => router.push('/(game)/accusation')}><Text style={styles.accuse}>Ready to accuse? →</Text></Pressable>
        </View>
      </KeyboardAvoidingView>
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
  nameBlock: { position: 'absolute', left: spacing.lg, bottom: spacing.md },
  relation: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 2 },
  name: { fontFamily: fonts.display, fontSize: 34, color: '#fff', letterSpacing: 1, lineHeight: 36 },
  loc: { fontFamily: fonts.mono, fontSize: 10, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, marginTop: 2 },
  vitals: { position: 'absolute', right: spacing.lg, bottom: spacing.md, gap: 6, alignItems: 'flex-end' },
  vital: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(20,20,25,0.85)', borderWidth: 1, borderColor: colors.border, borderRadius: 4, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  vitalText: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.text, letterSpacing: 1 },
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
  bubbleLie: { borderColor: colors.stampRed, borderWidth: 1 },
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
  lieStamp: { position: 'absolute', top: -8, right: 8, borderWidth: 2, borderColor: colors.stampRed, borderRadius: 3, paddingHorizontal: 5, transform: [{ rotate: '-6deg' }], backgroundColor: colors.bg, zIndex: 2 },
  lieStampText: { fontFamily: fonts.display, fontSize: 10, color: colors.stampRed, letterSpacing: 1 },
  dock: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg, paddingTop: spacing.sm, gap: spacing.sm },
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
  accuse: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
});
