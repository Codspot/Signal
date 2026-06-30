import { FontAwesome5 } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import type { MessageThread } from '../../../data/caseSchema';
import { fonts, spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';

interface Props {
  threads: MessageThread[];
  onBack: () => void;
}

const BLUE = '#007AFF';
const GREY = '#E9E9EB';

/** Photoreal light iMessage app (the seized victim's phone). */
export function MessagesApp({ threads, onBack }: Props) {
  const [open, setOpen] = useState<number | null>(null);

  if (open != null && threads[open]) {
    return <Conversation thread={threads[open]} onBack={() => setOpen(null)} />;
  }

  return (
    <View style={styles.light}>
      <View style={styles.listHeader}>
        <Pressable onPress={onBack} hitSlop={10} style={styles.hdrLeft}>
          <FontAwesome5 name="chevron-left" size={16} color={BLUE} />
          <Text style={styles.hdrBlue}>Home</Text>
        </Pressable>
        <Text style={styles.hdrTitle}>Messages</Text>
        <FontAwesome5 name="edit" size={16} color={BLUE} />
      </View>
      {threads.map((t, i) => {
        const last = t.thread[t.thread.length - 1];
        const unread = t.thread.some((m) => m.isClue);
        return (
          <Pressable key={i} onPress={() => setOpen(i)} style={({ pressed }) => [styles.threadRow, pressed && { backgroundColor: '#f2f2f2' }]}>
            {unread && <View style={styles.unreadDot} />}
            <View style={styles.avatar}><Text style={styles.avatarText}>{t.contact.charAt(0)}</Text></View>
            <View style={styles.threadBody}>
              <Text style={styles.contact} numberOfLines={1}>{t.contact}</Text>
              <Text style={styles.preview} numberOfLines={2}>{last?.text}</Text>
            </View>
            <FontAwesome5 name="chevron-right" size={12} color="#c4c4c6" />
          </Pressable>
        );
      })}
    </View>
  );
}

function Conversation({ thread, onBack }: { thread: MessageThread; onBack: () => void }) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);

  return (
    <View style={styles.light}>
      <View style={styles.convHeader}>
        <Pressable onPress={onBack} hitSlop={10}><FontAwesome5 name="chevron-left" size={18} color={BLUE} /></Pressable>
        <View style={styles.convContact}>
          <View style={styles.convAvatar}><Text style={styles.convAvatarText}>{thread.contact.charAt(0)}</Text></View>
          <Text style={styles.convName}>{thread.contact}</Text>
        </View>
        <FontAwesome5 name="video" size={18} color={BLUE} />
      </View>

      <View style={styles.convBody}>
        <Text style={styles.dateSep}>Today {thread.thread[0]?.time ?? ''}</Text>
        {thread.thread.map((m, i) => {
          const mine = m.sender === 'sarah' || m.sender === 'daniel' || m.sender === 'me';
          const clue = m.isClue;
          const isFound = clue && m.clueId ? found.includes(m.clueId) : false;
          const bubble = (
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs, clue && styles.clueBubble]}>
              <Text style={[styles.msg, mine && styles.msgMine]}>{m.text}</Text>
            </View>
          );
          return (
            <View key={i} style={[styles.msgRow, mine ? styles.rowMine : styles.rowTheirs]}>
              {clue ? (
                <Pressable onLongPress={() => promptCollect(m.clueId!, m.clueText, m.text)} delayLongPress={300}>{bubble}{isFound && <View style={styles.clueCheck}><FontAwesome5 name="check" size={8} color="#fff" /></View>}</Pressable>
              ) : bubble}
            </View>
          );
        })}
      </View>

      {/* iMessage input bar (cosmetic) */}
      <View style={styles.inputBar}>
        <View style={styles.plus}><FontAwesome5 name="plus" size={14} color="#8e8e93" /></View>
        <View style={styles.fakeInput}><Text style={styles.fakeInputText}>iMessage</Text></View>
        <FontAwesome5 name="microphone" size={16} color="#8e8e93" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  light: { flex: 1, backgroundColor: '#fff' },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, height: 48, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#d1d1d6' },
  hdrLeft: { flexDirection: 'row', alignItems: 'center', gap: 4, width: 70 },
  hdrBlue: { color: BLUE, fontSize: 16 },
  hdrTitle: { fontSize: 17, fontWeight: '700', color: '#000' },
  threadRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ececec' },
  unreadDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: BLUE, marginLeft: -4 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#c4c4c6', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  threadBody: { flex: 1 },
  contact: { fontSize: 16, fontWeight: '600', color: '#000' },
  preview: { fontSize: 14, color: '#8e8e93', marginTop: 1 },
  convHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, height: 52, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#d1d1d6' },
  convContact: { alignItems: 'center', gap: 2 },
  convAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#c4c4c6', alignItems: 'center', justifyContent: 'center' },
  convAvatarText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  convName: { fontSize: 11, color: '#000', fontWeight: '600' },
  convBody: { flex: 1, padding: spacing.md, gap: 4 },
  dateSep: { alignSelf: 'center', fontSize: 11, color: '#8e8e93', marginVertical: spacing.sm, fontWeight: '600' },
  msgRow: { flexDirection: 'row', marginVertical: 2 },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  theirs: { backgroundColor: GREY, borderBottomLeftRadius: 4 },
  mine: { backgroundColor: BLUE, borderBottomRightRadius: 4 },
  clueBubble: { borderLeftWidth: 3, borderLeftColor: '#FF6B35' },
  msg: { fontSize: 16, color: '#000', lineHeight: 21 },
  msgMine: { color: '#fff' },
  clueCheck: { position: 'absolute', top: -3, right: -3, width: 16, height: 16, borderRadius: 8, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#d1d1d6' },
  plus: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#e5e5ea', alignItems: 'center', justifyContent: 'center' },
  fakeInput: { flex: 1, height: 34, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth, borderColor: '#c4c4c6', justifyContent: 'center', paddingHorizontal: spacing.md },
  fakeInputText: { color: '#b0b0b5', fontSize: 15 },
});
