import { FontAwesome5 } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAsset } from '../../../src/assets/registry';
import { Stamp } from '../../../src/components/ui/Stamp';
import { caseNumberOf, getCaseById } from '../../../src/data/cases';
import { COIN_REWARDS } from '../../../src/stores/playerStore';
import { deviceKeysOf } from '../../../src/data/deviceMeta';
import { useCaseStore } from '../../../src/stores/caseStore';
import { colors, fonts, radius, spacing } from '../../../src/theme';

const EVIDENCE_LABEL: Record<string, { icon: React.ComponentProps<typeof FontAwesome5>['name']; label: string }> = {
  phone: { icon: 'mobile-alt', label: 'PHONE RECORDS' },
  bank: { icon: 'university', label: 'BANK STMTS' },
  cctv: { icon: 'video', label: 'CCTV FOOTAGE' },
  locker: { icon: 'lock', label: 'THE LOCKER' },
};

export default function CaseBriefingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const detectiveCase = getCaseById(id);
  const beginInvestigation = useCaseStore((s) => s.beginInvestigation);

  if (!detectiveCase) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.missing}>Case not found.</Text>
        <Pressable onPress={() => router.back()}><Text style={styles.link}>Go back</Text></Pressable>
      </View>
    );
  }

  const { victim, suspects } = detectiveCase.characters;
  const victimPhoto = getAsset(victim.photo);
  const deviceKeys = deviceKeysOf(detectiveCase.devices);

  const onBegin = () => {
    beginInvestigation(detectiveCase.id);
    router.replace('/(game)/devices');
  };

  return (
    <View style={styles.screen}>
      {/* Top bar */}
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <FontAwesome5 name="arrow-left" size={18} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>CASE BRIEFING</Text>
        <View style={{ width: 18 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]} showsVerticalScrollIndicator={false}>
        {/* Title */}
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.caseNo}>CASE FILE #{caseNumberOf(detectiveCase)}</Text>
            <Text style={styles.title}>{detectiveCase.title}</Text>
          </View>
          <Stamp label="UNSOLVED" variant="red" rotate={10} />
        </View>
        <View style={styles.metaRow}>
          <View style={styles.stars}>
            {Array.from({ length: 5 }).map((_, i) => (
              <FontAwesome5 key={i} name="star" solid={i < detectiveCase.difficulty} size={13} color={i < detectiveCase.difficulty ? colors.accent : colors.textFaint} />
            ))}
          </View>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.est}>Est. {detectiveCase.estimatedTime} mins</Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.reward}>up to {COIN_REWARDS.caseSolved + COIN_REWARDS.fullSolveBonus} 🪙</Text>
        </View>

        {/* Victim file */}
        <View style={styles.fileWrap}>
          <View style={styles.clip} />
          <View style={styles.file}>
            <Text style={styles.fileHeader}>SUBJECT: VICTIM</Text>
            <View style={styles.victimRow}>
              <View style={styles.victimPhotoFrame}>
                {victimPhoto ? <Image source={victimPhoto} style={styles.victimPhoto} resizeMode="cover" /> : <FontAwesome5 name="user" size={32} color="#8a7f60" />}
              </View>
              <View style={styles.fields}>
                <Field label="NAME" value={victim.name} />
                {victim.dob && <Field label="D.O.B" value={victim.dob} />}
                <Field label="OCCUPATION" value={victim.occupation} />
                <Field label="STATUS" value="MISSING" danger />
              </View>
            </View>
          </View>
        </View>

        {/* Persons of interest — scrolls horizontally for any number of suspects */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionLabel}>PERSONS OF INTEREST</Text>
          <Text style={styles.count}>{suspects.length}</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.suspectRow}
        >
          {suspects.map((s, i) => {
            const photo = getAsset(s.photo);
            return (
              <View key={s.id} style={styles.suspectCard}>
                <View style={styles.suspectNum}><Text style={styles.suspectNumText}>{i + 1}</Text></View>
                <View style={styles.suspectPhotoFrame}>
                  {photo ? <Image source={photo} style={styles.suspectPhoto} resizeMode="cover" /> : <FontAwesome5 name="user-secret" size={28} color={colors.textMuted} />}
                </View>
                <Text style={styles.suspectName} numberOfLines={1}>{s.name}</Text>
                <Text style={styles.suspectRelation} numberOfLines={1}>{s.relation.toUpperCase()}</Text>
              </View>
            );
          })}
        </ScrollView>

        {/* Available evidence */}
        <Text style={styles.section}>AVAILABLE EVIDENCE</Text>
        <View style={styles.tags}>
          {deviceKeys.map((k) => {
            const meta = EVIDENCE_LABEL[k];
            if (!meta) return null;
            return (
              <View key={k} style={styles.tag}>
                <FontAwesome5 name={meta.icon} size={12} color={colors.textMuted} />
                <Text style={styles.tagText}>{meta.label}</Text>
              </View>
            );
          })}
          <View style={[styles.tag, styles.tagLocked]}>
            <FontAwesome5 name="lock" size={11} color={colors.textFaint} />
            <View style={styles.redacted} />
            <Text style={styles.tagText}>REPORT</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable onPress={onBegin} style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}>
          <Text style={styles.ctaText}>BEGIN INVESTIGATION</Text>
          <FontAwesome5 name="arrow-right" size={14} color="#0A0A0F" />
        </Pressable>
      </View>
    </View>
  );
}

function Field({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={[styles.fieldValue, danger && { color: colors.stampRed }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  missing: { color: colors.textMuted, fontFamily: fonts.mono },
  link: { color: colors.accent, fontFamily: fonts.monoBold },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  topTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.text, letterSpacing: 3 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  caseNo: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.accent, letterSpacing: 2 },
  title: { fontFamily: fonts.display, fontSize: 42, color: colors.text, letterSpacing: 1, lineHeight: 44, marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: -spacing.sm },
  stars: { flexDirection: 'row', gap: 4 },
  dot: { color: colors.textFaint },
  est: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted },
  reward: { fontFamily: fonts.monoBold, fontSize: 13, color: '#FFD56B' },

  fileWrap: { marginTop: spacing.xs },
  clip: { position: 'absolute', top: -8, right: 24, width: 11, height: 30, borderRadius: 6, borderWidth: 2.5, borderColor: '#9a9a9a', zIndex: 2, transform: [{ rotate: '12deg' }] },
  file: { backgroundColor: colors.paper, borderRadius: 4, padding: spacing.lg },
  fileHeader: { fontFamily: fonts.display, fontSize: 18, color: '#111', letterSpacing: 1, borderBottomWidth: 1, borderBottomColor: '#b3a988', paddingBottom: spacing.sm, marginBottom: spacing.md },
  victimRow: { flexDirection: 'row', gap: spacing.lg },
  victimPhotoFrame: { width: 100, height: 130, backgroundColor: '#fff', padding: 4, alignItems: 'center', justifyContent: 'center' },
  victimPhoto: { width: '100%', height: '100%' },
  fields: { flex: 1, gap: spacing.sm, justifyContent: 'center' },
  field: {},
  fieldLabel: { fontFamily: fonts.mono, fontSize: 10, color: '#6b6453', letterSpacing: 1 },
  fieldValue: { fontFamily: fonts.monoBold, fontSize: 15, color: '#111' },

  section: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textMuted, letterSpacing: 2, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  sectionLabel: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textMuted, letterSpacing: 2 },
  count: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.accent },
  suspectRow: { flexDirection: 'row', gap: spacing.md, marginTop: -spacing.xs, paddingRight: spacing.lg },
  suspectCard: { width: 128, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 4, padding: spacing.md, alignItems: 'center', gap: 6 },
  suspectNum: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  suspectNumText: { fontFamily: fonts.monoBold, fontSize: 11, color: '#0A0A0F' },
  suspectPhotoFrame: { width: '100%', aspectRatio: 1, backgroundColor: '#fff', padding: 4, alignItems: 'center', justifyContent: 'center' },
  suspectPhoto: { width: '100%', height: '100%' },
  suspectName: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.text },
  suspectRelation: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, letterSpacing: 1 },

  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: -spacing.xs },
  tag: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.surface },
  tagLocked: { opacity: 0.7 },
  tagText: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, letterSpacing: 1 },
  redacted: { width: 36, height: 12, backgroundColor: '#000' },

  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  cta: { backgroundColor: colors.accent, borderRadius: 4, paddingVertical: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  ctaPressed: { opacity: 0.9 },
  ctaText: { fontFamily: fonts.display, fontSize: 18, color: '#0A0A0F', letterSpacing: 2 },
});
