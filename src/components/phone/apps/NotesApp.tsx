import { FontAwesome5 } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NoteEntry } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';
import { IOSScreen } from '../IOSScreen';

interface Props {
  notes: NoteEntry[];
  onBack: () => void;
}

/** Light iOS Notes app. */
export function NotesApp({ notes, onBack }: Props) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);

  return (
    <IOSScreen title="Notes" onBack={onBack} accent="#E0A800" bg="#fff">
      {notes.length === 0 && <Text style={styles.empty}>No Notes</Text>}
      {notes.map((n, i) => {
        const isFound = n.clueId ? found.includes(n.clueId) : false;
        const Row = (
          <View style={[styles.note, n.isClue && styles.clue]}>
            <Text style={styles.title} numberOfLines={1}>{n.title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.date}>{n.date}</Text>
              <Text style={styles.body} numberOfLines={1}> {n.body.replace(/\n/g, '  ')}</Text>
            </View>
            {isFound && <View style={styles.check}><FontAwesome5 name="check" size={8} color="#fff" /></View>}
          </View>
        );
        return n.isClue ? (
          <Pressable key={i} onLongPress={() => promptCollect(n.clueId!, n.clueText, n.title)} delayLongPress={300}>{Row}</Pressable>
        ) : (
          <View key={i}>{Row}</View>
        );
      })}
    </IOSScreen>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: '#9a9a9e', marginTop: spacing.xxl, fontSize: 16 },
  note: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ededed' },
  clue: { borderLeftWidth: 3, borderLeftColor: '#FF6B35' },
  title: { fontSize: 17, fontWeight: '600', color: '#000' },
  metaRow: { flexDirection: 'row', marginTop: 2 },
  date: { fontSize: 14, color: '#000' },
  body: { fontSize: 14, color: '#8e8e93', flex: 1 },
  check: { position: 'absolute', top: spacing.md, right: spacing.md, width: 16, height: 16, borderRadius: 8, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' },
});
