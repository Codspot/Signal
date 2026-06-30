import { FontAwesome5 } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CallEntry, CallType } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';
import { IOSScreen } from '../IOSScreen';

interface Props {
  calls: CallEntry[];
  onBack: () => void;
}

const META: Record<CallType, { icon: React.ComponentProps<typeof FontAwesome5>['name']; missed: boolean }> = {
  incoming: { icon: 'phone-alt', missed: false },
  outgoing: { icon: 'phone-alt', missed: false },
  missed: { icon: 'phone-slash', missed: true },
};

/** Light iOS Phone — Recents tab. */
export function CallLogApp({ calls, onBack }: Props) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);

  return (
    <IOSScreen title="Recents" onBack={onBack} bg="#fff">
      {calls.map((c, i) => {
        const meta = META[c.type];
        const isFound = c.clueId ? found.includes(c.clueId) : false;
        const row = (
          <View style={[styles.row, c.isClue && styles.clue]}>
            <FontAwesome5 name={meta.icon} size={14} color={meta.missed ? '#FF3B30' : '#34C759'} style={styles.dir} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, meta.missed && { color: '#FF3B30' }]}>{c.name}</Text>
              <Text style={styles.sub}>{c.type === 'missed' ? 'Missed' : 'mobile'}{c.duration ? ` · ${c.duration}` : ''}</Text>
            </View>
            <Text style={styles.time}>{c.time}</Text>
            {isFound && <View style={styles.check}><FontAwesome5 name="check" size={8} color="#fff" /></View>}
          </View>
        );
        return c.isClue ? <Pressable key={i} onLongPress={() => promptCollect(c.clueId!, c.clueText, c.name)} delayLongPress={300}>{row}</Pressable> : <View key={i}>{row}</View>;
      })}
    </IOSScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ededed' },
  clue: { borderLeftWidth: 3, borderLeftColor: '#FF6B35' },
  dir: { width: 16 },
  name: { fontSize: 17, fontWeight: '600', color: '#000' },
  sub: { fontSize: 13, color: '#8e8e93', marginTop: 1 },
  time: { fontSize: 14, color: '#8e8e93' },
  check: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' },
});
