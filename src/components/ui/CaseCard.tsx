import { FontAwesome5 } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { getAsset } from '../../assets/registry';
import type { DetectiveCase } from '../../data/caseSchema';
import type { CaseStatus } from '../../stores/caseStore';
import { colors, fonts, spacing } from '../../theme';

interface Props {
  detectiveCase: DetectiveCase;
  status: CaseStatus;
  caseNumber: number;
  onPress: () => void;
}

const STATUS: Record<CaseStatus, { label: string; color: string } | null> = {
  not_started: { label: 'UNOPENED', color: '#6b6453' },
  in_progress: { label: 'IN PROGRESS', color: colors.accent },
  solved: { label: 'SOLVED', color: '#2e7d32' },
  failed: { label: 'COLD CASE', color: colors.stampBlue },
};

/** A case archive row styled as a manila mini case-file with a pinned photo. */
export function CaseCard({ detectiveCase, status, caseNumber, onPress }: Props) {
  const cover = getAsset(detectiveCase.cover);
  const badge = STATUS[status];

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.clip} />

      {/* pinned photo */}
      <View style={styles.photoFrame}>
        {cover ? (
          <Image source={cover} style={styles.photo} resizeMode="cover" />
        ) : (
          <View style={[styles.photo, styles.photoFallback]}>
            <FontAwesome5 name="folder" size={20} color="#8a7f60" />
          </View>
        )}
        <View style={styles.photoInset} pointerEvents="none" />
      </View>

      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text style={styles.caseNo}>CASE #{caseNumber}</Text>
          <View style={styles.stars}>
            {Array.from({ length: 4 }).map((_, i) => (
              <FontAwesome5 key={i} name="star" solid={i < detectiveCase.difficulty} size={10} color={i < detectiveCase.difficulty ? colors.accent : '#b3a988'} />
            ))}
          </View>
        </View>
        <Text style={styles.title} numberOfLines={2}>{detectiveCase.title}</Text>
        {badge && (
          <View style={[styles.stamp, { borderColor: badge.color }]}>
            <Text style={[styles.stampText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.paperBorder,
    borderRadius: 3,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  pressed: { opacity: 0.92 },
  clip: {
    position: 'absolute',
    top: -7,
    left: 14,
    width: 10,
    height: 26,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#9a9a9a',
    backgroundColor: 'transparent',
    transform: [{ rotate: '6deg' }],
    zIndex: 2,
  },
  photoFrame: { width: 64, height: 80, backgroundColor: '#fff', padding: 3 },
  photo: { width: '100%', height: '100%' },
  photoFallback: { backgroundColor: '#cfc4a3', alignItems: 'center', justifyContent: 'center' },
  photoInset: { position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  body: { flex: 1, gap: spacing.xs },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  caseNo: { fontFamily: fonts.monoBold, fontSize: 10, color: '#6b6453', letterSpacing: 1 },
  stars: { flexDirection: 'row', gap: 3 },
  title: { fontFamily: fonts.display, fontSize: 20, color: '#111', letterSpacing: 0.5, lineHeight: 22 },
  stamp: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 1, marginTop: 2, transform: [{ rotate: '-5deg' }] },
  stampText: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1 },
});
