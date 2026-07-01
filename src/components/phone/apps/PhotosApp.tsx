import { FontAwesome5 } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { getAsset } from '../../../assets/registry';
import type { Photo } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';
import { IOSScreen } from '../IOSScreen';
import { ForensicPhoto } from './ForensicPhoto';

interface Props {
  photos: Photo[];
  onBack: () => void;
}

/** Light iOS Photos. Tap a photo → real pinch-zoom viewer (find details by
 *  zooming, hold to log). Long-press a thumbnail to log it directly. */
export function PhotosApp({ photos, onBack }: Props) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);
  const [open, setOpen] = useState<{ src: ImageSourcePropType | null; photo: Photo } | null>(null);

  if (open) {
    return <ForensicPhoto source={open.src} photo={open.photo} onBack={() => setOpen(null)} />;
  }

  return (
    <IOSScreen title="Photos" onBack={onBack} bg="#fff">
      <View style={styles.grid}>
        {photos.map((p, i) => {
          const src = getAsset(p.file);
          const isFound = p.clueId ? found.includes(p.clueId) : false;
          const hasHidden = (p.hotspots?.length ?? 0) > 0;
          return (
            <Pressable
              key={i}
              style={styles.cell}
              onPress={() => setOpen({ src, photo: p })}
              onLongPress={() => p.clueId && promptCollect(p.clueId, p.clueText, p.clueText ?? 'Photo')}
              delayLongPress={300}
            >
              {src ? <Image source={src} style={styles.img} resizeMode="cover" /> : <View style={[styles.img, styles.ph]}><FontAwesome5 name="image" size={22} color="#c4c4c6" /></View>}
              {isFound && <View style={styles.check}><FontAwesome5 name="check" size={9} color="#fff" /></View>}
              {hasHidden && <View style={styles.magBadge}><FontAwesome5 name="search-plus" size={9} color="#fff" /></View>}
            </Pressable>
          );
        })}
        {photos.length === 0 && <Text style={styles.empty}>No Photos</Text>}
      </View>
    </IOSScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '33.333%', aspectRatio: 1, padding: 1 },
  img: { width: '100%', height: '100%' },
  ph: { backgroundColor: '#ececec', alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', bottom: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  magBadge: { position: 'absolute', top: 6, left: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(10,10,15,0.7)', alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', color: '#9a9a9e', marginTop: spacing.xxl, fontSize: 16, width: '100%' },
});
