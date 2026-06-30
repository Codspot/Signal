import { FontAwesome5 } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { MapEntry } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';

interface Props {
  entries: MapEntry[];
  onBack: () => void;
}

// Scattered pin positions over the faux map.
const PINS = [
  { top: '22%', left: '60%' },
  { top: '38%', left: '28%' },
  { top: '15%', left: '34%' },
] as const;

/** A stylized iOS-Maps-like screen: faux map with pins + a saved-places sheet. */
export function MapsApp({ entries, onBack }: Props) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);

  return (
    <View style={styles.screen}>
      {/* faux map */}
      <View style={styles.map}>
        <View style={[styles.block, styles.park, { top: '10%', left: '8%', width: '34%', height: '22%' }]} />
        <View style={[styles.block, styles.water, { top: '55%', left: '50%', width: '55%', height: '40%' }]} />
        <View style={[styles.road, { top: '30%', left: '-10%', width: '130%', transform: [{ rotate: '4deg' }] }]} />
        <View style={[styles.road, { top: '62%', left: '-10%', width: '130%', transform: [{ rotate: '-6deg' }] }]} />
        <View style={[styles.roadV, { left: '40%', top: '-10%', height: '130%' }]} />
        <View style={[styles.roadV, { left: '72%', top: '-10%', height: '130%', transform: [{ rotate: '8deg' }] }]} />

        {entries.slice(0, PINS.length).map((e, i) => (
          <Pressable
            key={i}
            onLongPress={() => e.isClue && e.clueId && promptCollect(e.clueId, e.clueText, e.savedLocation)}
            delayLongPress={300}
            style={[styles.pin, { top: PINS[i].top as any, left: PINS[i].left as any }]}
          >
            <FontAwesome5 name="map-marker-alt" size={30} color={e.isClue ? '#FF3B30' : '#8e8e93'} />
          </Pressable>
        ))}
      </View>

      {/* back */}
      <Pressable onPress={onBack} hitSlop={10} style={styles.back}>
        <FontAwesome5 name="chevron-left" size={16} color="#007AFF" />
        <Text style={styles.backText}>Home</Text>
      </Pressable>

      {/* bottom sheet: saved places */}
      <View style={styles.sheet}>
        <View style={styles.grabber} />
        <Text style={styles.sheetTitle}>Recents</Text>
        {entries.map((e, i) => {
          const isFound = e.clueId ? found.includes(e.clueId) : false;
          const row = (
            <View style={styles.placeRow}>
              <View style={styles.placeIcon}><FontAwesome5 name="map-pin" size={13} color="#fff" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.placeName}>{e.savedLocation}</Text>
                <Text style={styles.placeTime}>{e.savedTime}</Text>
              </View>
              {isFound && <View style={styles.check}><FontAwesome5 name="check" size={8} color="#fff" /></View>}
            </View>
          );
          return e.isClue ? (
            <Pressable key={i} onLongPress={() => promptCollect(e.clueId!, e.clueText, e.savedLocation)} delayLongPress={300}>{row}</Pressable>
          ) : <View key={i}>{row}</View>;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#dfe4e8' },
  map: { flex: 1, overflow: 'hidden' },
  block: { position: 'absolute', borderRadius: 6 },
  park: { backgroundColor: '#cfe6c2' },
  water: { backgroundColor: '#bcd6e8' },
  road: { position: 'absolute', height: 10, backgroundColor: '#fff' },
  roadV: { position: 'absolute', width: 8, backgroundColor: '#fff' },
  pin: { position: 'absolute' },
  back: { position: 'absolute', top: spacing.sm, left: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, paddingHorizontal: spacing.sm, paddingVertical: 6 },
  backText: { color: '#007AFF', fontSize: 15 },
  sheet: { backgroundColor: '#f7f7f7', borderTopLeftRadius: 14, borderTopRightRadius: 14, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.lg, gap: spacing.xs, maxHeight: '42%' },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: '#c4c4c6', marginBottom: spacing.sm },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: '#000', marginBottom: spacing.xs },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e3e3e3' },
  placeIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center' },
  placeName: { fontSize: 16, fontWeight: '600', color: '#000' },
  placeTime: { fontSize: 13, color: '#8e8e93' },
  check: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' },
});
