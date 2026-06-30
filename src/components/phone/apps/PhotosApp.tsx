import { FontAwesome5 } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { getAsset } from '../../../assets/registry';
import type { Photo } from '../../../data/caseSchema';
import { useEvidenceStore } from '../../../stores/evidenceStore';
import { fonts, spacing } from '../../../theme';
import { useClueCollector } from '../ClueCollector';
import { IOSScreen } from '../IOSScreen';
import { ForensicPhoto } from './ForensicPhoto';

interface Props {
  photos: Photo[];
  onBack: () => void;
}

/** Light iOS Photos — tap a photo to view fullscreen, long-press to log evidence,
 *  and examine photos with hidden details under a forensic magnifier. */
export function PhotosApp({ photos, onBack }: Props) {
  const { promptCollect } = useClueCollector();
  const found = useEvidenceStore((s) => s.collectedClueIds);
  const [open, setOpen] = useState<{ src: ImageSourcePropType | null; photo: Photo } | null>(null);
  const [examine, setExamine] = useState(false);

  if (open && examine) {
    return <ForensicPhoto source={open.src} photo={open.photo} onBack={() => setExamine(false)} />;
  }

  if (open) {
    const hasHidden = (open.photo.hotspots?.length ?? 0) > 0;
    const hiddenFound = open.photo.hotspots?.filter((h) => found.includes(h.id)).length ?? 0;
    const hiddenTotal = open.photo.hotspots?.length ?? 0;
    return (
      <View style={styles.viewer}>
        <Pressable style={styles.viewerClose} onPress={() => { setExamine(false); setOpen(null); }} hitSlop={12}>
          <FontAwesome5 name="chevron-left" size={18} color="#fff" />
          <Text style={styles.viewerCloseText}>Photos</Text>
        </Pressable>
        <Pressable
          style={styles.viewerImgWrap}
          onLongPress={() => open.photo.clueId && promptCollect(open.photo.clueId, open.photo.clueText, open.photo.clueText ?? 'Photo')}
          delayLongPress={300}
        >
          {open.src ? <Image source={open.src} style={styles.viewerImg} resizeMode="contain" /> : <FontAwesome5 name="image" size={48} color="#444" />}
        </Pressable>
        {hasHidden && (
          <Pressable style={styles.examineBtn} onPress={() => setExamine(true)}>
            <FontAwesome5 name="search-plus" size={14} color="#0A0A0F" />
            <Text style={styles.examineText}>EXAMINE CLOSELY</Text>
            <View style={styles.examineCount}><Text style={styles.examineCountText}>{hiddenFound}/{hiddenTotal}</Text></View>
          </Pressable>
        )}
        <Text style={styles.viewerHint}>{open.photo.date} · hold the photo to log it as evidence</Text>
      </View>
    );
  }

  return (
    <IOSScreen title="Photos" onBack={onBack} bg="#fff">
      <View style={styles.grid}>
        {photos.map((p, i) => {
          const src = getAsset(p.file);
          const isFound = p.clueId ? found.includes(p.clueId) : false;
          return (
            <Pressable
              key={i}
              style={styles.cell}
              onPress={() => { setExamine(false); setOpen({ src, photo: p }); }}
              onLongPress={() => p.clueId && promptCollect(p.clueId, p.clueText, p.clueText ?? 'Photo')}
              delayLongPress={300}
            >
              {src ? <Image source={src} style={styles.img} resizeMode="cover" /> : <View style={[styles.img, styles.ph]}><FontAwesome5 name="image" size={22} color="#c4c4c6" /></View>}
              {isFound && <View style={styles.check}><FontAwesome5 name="check" size={9} color="#fff" /></View>}
              {(p.hotspots?.length ?? 0) > 0 && <View style={styles.magBadge}><FontAwesome5 name="search-plus" size={9} color="#fff" /></View>}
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
  examineBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'center', backgroundColor: '#FF6B35', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10, marginBottom: 6 },
  examineText: { fontFamily: fonts.display, fontSize: 14, color: '#0A0A0F', letterSpacing: 1 },
  examineCount: { backgroundColor: 'rgba(10,10,15,0.25)', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 },
  examineCountText: { fontFamily: fonts.monoBold, fontSize: 11, color: '#0A0A0F' },
  empty: { textAlign: 'center', color: '#9a9a9e', marginTop: spacing.xxl, fontSize: 16, width: '100%' },
  viewer: { flex: 1, backgroundColor: '#000' },
  viewerClose: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: spacing.md },
  viewerCloseText: { color: '#fff', fontSize: 16 },
  viewerImgWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  viewerImg: { width: '100%', height: '100%' },
  viewerHint: { color: 'rgba(255,255,255,0.7)', fontSize: 12, textAlign: 'center', padding: spacing.md },
});
