import { FontAwesome5 } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { getAsset } from '../../assets/registry';
import type { LockerItem } from '../../data/caseSchema';
import { colors, fonts, spacing } from '../../theme';
import { useClueCollector } from '../phone/ClueCollector';

/**
 * A grid of documents/objects that open into a paper card and can be held to
 * log as evidence. Shared by the locker and the phone's vault app — both hold
 * the same thing: what the victim kept behind a lock.
 */
export function DocumentGrid({ items, onDark = true }: { items: LockerItem[]; onDark?: boolean }) {
  const { promptCollect } = useClueCollector();
  const [open, setOpen] = useState<LockerItem | null>(null);

  return (
    <>
      <View style={styles.grid}>
        {items.map((it, i) => {
          const src = getAsset(it.image);
          return (
            <Pressable
              key={i}
              style={[styles.item, !onDark && styles.itemLight]}
              onPress={() => setOpen(it)}
              onLongPress={() => it.clueId && promptCollect(it.clueId, it.clueText, it.name)}
              delayLongPress={300}
            >
              <View style={styles.bagTop}>
                <FontAwesome5 name="file-alt" size={10} color="#8a7f60" />
                <Text style={styles.bagTag}>{it.tag ?? 'DOCUMENT'}</Text>
              </View>
              <View style={styles.itemPhoto}>
                {src ? <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <FontAwesome5 name="scroll" size={26} color="#8a7f60" />}
              </View>
              <Text style={[styles.itemName, !onDark && styles.itemNameLight]} numberOfLines={1}>{it.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setOpen(null)}>
          <Pressable style={styles.card} onPress={() => {}}>
            {open && (
              <>
                <Text style={styles.cardTag}>{open.tag ?? 'DOCUMENT'}</Text>
                {getAsset(open.image) && <Image source={getAsset(open.image)!} style={styles.cardImg} resizeMode="cover" />}
                <Text style={styles.cardName}>{open.name}</Text>
                <Text style={styles.cardDesc}>{open.description}</Text>
                {open.clueId && (
                  <Pressable onLongPress={() => promptCollect(open.clueId!, open.clueText, open.name)} delayLongPress={300} style={styles.logBtn}>
                    <FontAwesome5 name="folder-plus" size={13} color="#0A0A0F" />
                    <Text style={styles.logText}>HOLD TO LOG AS EVIDENCE</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => setOpen(null)} style={styles.closeBtn}><Text style={styles.closeText}>CLOSE</Text></Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const PAPER = '#ECE4CE';
const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  item: { width: '47%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.sm, gap: spacing.sm },
  itemLight: { backgroundColor: '#f2ede0', borderColor: '#d8cfb4' },
  bagTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bagTag: { fontFamily: fonts.monoBold, fontSize: 9, color: colors.textMuted, letterSpacing: 1 },
  itemPhoto: { width: '100%', aspectRatio: 1, backgroundColor: '#141414', borderRadius: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  itemName: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.text },
  itemNameLight: { color: '#1a1308' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { width: '100%', maxWidth: 360, backgroundColor: PAPER, borderRadius: 6, padding: spacing.lg, gap: spacing.sm },
  cardTag: { fontFamily: fonts.monoBold, fontSize: 10, color: '#6b6453', letterSpacing: 2 },
  cardImg: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#111', borderRadius: 3 },
  cardName: { fontFamily: fonts.display, fontSize: 22, color: '#1a1308', letterSpacing: 0.5 },
  cardDesc: { fontFamily: fonts.mono, fontSize: 13, color: '#1a1308', lineHeight: 19 },
  logBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: 6, paddingVertical: spacing.md, marginTop: spacing.xs },
  logText: { color: '#0A0A0F', fontFamily: fonts.display, fontSize: 13, letterSpacing: 1 },
  closeBtn: { alignSelf: 'flex-end', paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  closeText: { fontFamily: fonts.display, fontSize: 14, color: '#1a1308', letterSpacing: 1 },
});
