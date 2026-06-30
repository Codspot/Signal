import { FontAwesome5 } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BrowserEntry } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';
import { IOSScreen } from '../IOSScreen';

interface Props {
  history: BrowserEntry[];
  onBack: () => void;
}

/** Light iOS Safari — History. */
export function BrowserHistoryApp({ history, onBack }: Props) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);

  return (
    <IOSScreen title="History" onBack={onBack} bg="#fff">
      {history.map((h, i) => {
        const isFound = h.clueId ? found.includes(h.clueId) : false;
        const row = (
          <View style={[styles.row, h.isClue && styles.clue]}>
            <View style={styles.favicon}><FontAwesome5 name="search" size={12} color="#8e8e93" /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.query} numberOfLines={1}>{h.url}</Text>
              <Text style={styles.sub}>google.com · {h.date}</Text>
            </View>
            {isFound && <View style={styles.check}><FontAwesome5 name="check" size={8} color="#fff" /></View>}
          </View>
        );
        return h.isClue ? <Pressable key={i} onLongPress={() => promptCollect(h.clueId!, h.clueText, h.url)} delayLongPress={300}>{row}</Pressable> : <View key={i}>{row}</View>;
      })}
    </IOSScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ededed' },
  clue: { borderLeftWidth: 3, borderLeftColor: '#FF6B35' },
  favicon: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#f0f0f3', alignItems: 'center', justifyContent: 'center' },
  query: { fontSize: 16, color: '#000' },
  sub: { fontSize: 13, color: '#8e8e93', marginTop: 1 },
  check: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' },
});
