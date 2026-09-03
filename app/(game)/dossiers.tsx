import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { getAsset } from '../../src/assets/registry';
import { DeviceShell } from '../../src/components/device/DeviceShell';
import { useClueCollector } from '../../src/components/phone/ClueCollector';
import { Stamp } from '../../src/components/ui/Stamp';
import type { DossierSection, Suspect, Victim } from '../../src/data/caseSchema';
import { getCaseById } from '../../src/data/cases';
import { tap } from '../../src/services/feedback';
import { useCaseStore } from '../../src/stores/caseStore';
import { useEvidenceStore } from '../../src/stores/evidenceStore';
import { colors, fonts, spacing } from '../../src/theme';

/**
 * CASE FILES — the files ON people, as opposed to the devices taken FROM them.
 * The victim's file holds the fixed points (time of death), which is what makes
 * every timestamp puzzle fair; each suspect's file holds their signed statement
 * — the sentence a later clue breaks.
 */
export default function DossiersScreen() {
  const router = useRouter();
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const c = activeCaseId ? getCaseById(activeCaseId) : undefined;
  const [openId, setOpenId] = useState<string>('victim');

  if (!c) {
    return (
      <DeviceShell title="Case Files" onBack={() => router.back()}>
        <Text style={styles.note}>No active investigation.</Text>
      </DeviceShell>
    );
  }

  const { victim, suspects } = c.characters;
  const tabs = [
    { id: 'victim', name: victim.name, photo: victim.photo, tag: 'VICTIM' },
    ...suspects.map((s) => ({ id: s.id, name: s.name, photo: s.photo, tag: 'SUSPECT' })),
  ];
  const suspect = suspects.find((s) => s.id === openId);

  return (
    <DeviceShell title="Case Files" onBack={() => router.back()}>
      {/* the row of files on the desk */}
      <View style={styles.tabs}>
        {tabs.map((t) => {
          const src = getAsset(t.photo);
          const on = t.id === openId;
          return (
            <Pressable key={t.id} onPress={() => { tap(); setOpenId(t.id); }} style={[styles.tab, on && styles.tabOn]}>
              <View style={styles.tabPhoto}>
                {src ? <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />
                     : <FontAwesome5 name="user" size={18} color="#6b6453" />}
                {!on && <View style={styles.tabDim} />}
              </View>
              <Text style={[styles.tabName, on && styles.tabNameOn]} numberOfLines={1}>
                {t.name.split(' ')[0].toUpperCase()}
              </Text>
              <Text style={styles.tabTag}>{t.tag}</Text>
            </Pressable>
          );
        })}
      </View>

      {openId === 'victim' ? <VictimFile victim={victim} /> : suspect ? <SuspectFile suspect={suspect} /> : null}
    </DeviceShell>
  );
}

function VictimFile({ victim }: { victim: Victim }) {
  const src = getAsset(victim.photo);
  return (
    <View style={styles.file}>
      <View style={styles.clip} />
      <View style={styles.fileStamp}><Stamp label="DECEASED" variant="red" size="sm" rotate={7} /></View>

      <View style={styles.fileHead}>
        <View style={styles.mug}>
          {src ? <Image source={src} style={StyleSheet.absoluteFill} resizeMode="cover" />
               : <FontAwesome5 name="user" size={26} color="#6b6453" />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.fileName}>{victim.name.toUpperCase()}</Text>
          <Text style={styles.fileRole}>{victim.occupation}</Text>
        </View>
      </View>

      <Field label="AGE" value={String(victim.age)} />
      {victim.dob && <Field label="DATE OF BIRTH" value={victim.dob} />}
      {victim.lastSeen && <Field label="LAST SEEN" value={victim.lastSeen} />}
      {victim.timeOfDeath && <Field label="TIME OF DEATH" value={victim.timeOfDeath} strong />}
      {victim.causeOfDeath && <Field label="CAUSE (RECORDED)" value={victim.causeOfDeath} />}
      {victim.foundBy && <Field label="FOUND BY" value={victim.foundBy} />}

      <Text style={styles.fileFoot}>
        These are the fixed points. Every claim you hear is measured against them.
      </Text>
    </View>
  );
}

function SuspectFile({ suspect }: { suspect: Suspect }) {
  const src = getAsset(suspect.photo);
  const d = suspect.dossier;
  return (
    <>
      <View style={styles.file}>
        <View style={styles.clip} />
        <View style={styles.fileHead}>
          <View style={styles.mug}>
            {src ? <Image source={src} style={[StyleSheet.absoluteFill, styles.gray]} resizeMode="cover" />
                 : <FontAwesome5 name="user" size={26} color="#6b6453" />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fileName}>{suspect.name.toUpperCase()}</Text>
            <Text style={styles.fileRole}>{suspect.relation}</Text>
          </View>
        </View>

        {d?.age !== undefined && <Field label="AGE" value={String(d.age)} />}
        {d?.address && <Field label="KNOWN ADDRESS" value={d.address} />}
        <Field label="STATED MOTIVE / GRIEVANCE" value={suspect.motive} />
        <Field label="ALIBI GIVEN" value={suspect.alibi} />
      </View>

      {d?.statement && (
        <View style={styles.statement}>
          <View style={styles.statementTop}>
            <Text style={styles.statementLabel}>SIGNED STATEMENT</Text>
            {d.statementTime && <Text style={styles.statementTime}>{d.statementTime}</Text>}
          </View>
          <Text style={styles.quote}>“{d.statement}”</Text>
          <Text style={styles.sig}>— {suspect.name}</Text>
        </View>
      )}

      {d?.sections?.map((sec, i) => <Section key={i} section={sec} />)}

      {!d && (
        <Text style={styles.note}>
          No file assembled for this suspect yet.
        </Text>
      )}
    </>
  );
}

function Section({ section }: { section: DossierSection }) {
  const { promptCollect } = useClueCollector();
  const collected = useEvidenceStore((s) => s.collectedClueIds);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <FontAwesome5 name={(section.icon ?? 'folder') as any} size={12} color={colors.accent} />
        <Text style={styles.sectionTitle}>{section.title.toUpperCase()}</Text>
      </View>

      {section.lines.map((l, i) => {
        const logged = !!l.clueId && collected.includes(l.clueId);
        return (
          <Pressable
            key={i}
            style={[styles.line, l.flagged && styles.lineFlagged]}
            onLongPress={() => l.clueId && promptCollect(l.clueId, l.clueText, l.label)}
            delayLongPress={300}
            disabled={!l.clueId}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.lineLabel}>{l.label}</Text>
              <Text style={[styles.lineValue, l.flagged && styles.lineValueFlagged]}>{l.value}</Text>
            </View>
            {logged ? (
              <FontAwesome5 name="check" size={12} color={colors.accent} />
            ) : l.clueId ? (
              <Text style={styles.hold}>HOLD{'\n'}TO LOG</Text>
            ) : null}
          </Pressable>
        );
      })}

      {section.note && <Text style={styles.sectionNote}>{section.note}</Text>}
    </View>
  );
}

function Field({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={[styles.fieldValue, strong && styles.fieldValueStrong]}>{value}</Text>
    </View>
  );
}

const PAPER = '#D4C9A8';
const INK = '#1a1308';
const styles = StyleSheet.create({
  note: { color: colors.textMuted, fontFamily: fonts.mono, textAlign: 'center', marginTop: spacing.xl },

  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: spacing.sm, borderRadius: 6, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  tabOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  tabPhoto: { width: 44, height: 44, borderRadius: 3, overflow: 'hidden', backgroundColor: '#2a2a2a', alignItems: 'center', justifyContent: 'center' },
  tabDim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,15,0.45)' },
  tabName: { fontFamily: fonts.display, fontSize: 12, color: colors.textMuted, letterSpacing: 1 },
  tabNameOn: { color: colors.text },
  tabTag: { fontFamily: fonts.mono, fontSize: 8, color: colors.textMuted, letterSpacing: 1 },

  file: { backgroundColor: PAPER, borderRadius: 6, padding: spacing.lg, gap: spacing.sm },
  clip: { position: 'absolute', top: -7, left: 18, width: 10, height: 26, borderRadius: 5, borderWidth: 2, borderColor: '#9a9a9a', transform: [{ rotate: '8deg' }] },
  fileStamp: { position: 'absolute', top: 12, right: 10 },
  fileHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  mug: { width: 66, height: 80, borderRadius: 3, overflow: 'hidden', backgroundColor: '#c3b992', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  gray: { opacity: 0.92 },
  fileName: { fontFamily: fonts.display, fontSize: 22, color: INK, letterSpacing: 1 },
  fileRole: { fontFamily: fonts.mono, fontSize: 12, color: '#6b6453' },
  field: { borderTopWidth: 1, borderTopColor: 'rgba(26,19,8,0.14)', paddingTop: spacing.sm },
  fieldLabel: { fontFamily: fonts.monoBold, fontSize: 9, color: '#6b6453', letterSpacing: 1.5 },
  fieldValue: { fontFamily: fonts.mono, fontSize: 13, color: INK, lineHeight: 19 },
  fieldValueStrong: { fontFamily: fonts.monoBold, fontSize: 15 },
  fileFoot: { fontFamily: fonts.mono, fontSize: 11, color: '#6b6453', fontStyle: 'italic', marginTop: spacing.xs },

  statement: { backgroundColor: '#ECE4CE', borderRadius: 6, padding: spacing.lg, gap: spacing.sm, borderLeftWidth: 4, borderLeftColor: colors.accent },
  statementTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statementLabel: { fontFamily: fonts.monoBold, fontSize: 9, color: '#6b6453', letterSpacing: 2 },
  statementTime: { fontFamily: fonts.mono, fontSize: 10, color: '#6b6453' },
  quote: { fontFamily: fonts.mono, fontSize: 14, color: INK, lineHeight: 21 },
  sig: { fontFamily: fonts.display, fontSize: 13, color: '#6b6453', alignSelf: 'flex-end', letterSpacing: 1 },

  section: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: spacing.md, gap: spacing.xs },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  sectionTitle: { fontFamily: fonts.display, fontSize: 14, color: colors.text, letterSpacing: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  lineFlagged: { backgroundColor: 'rgba(200,40,40,0.08)', paddingHorizontal: spacing.sm, borderRadius: 4 },
  lineLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 1 },
  lineValue: { fontFamily: fonts.mono, fontSize: 13, color: colors.text, lineHeight: 19 },
  lineValueFlagged: { color: colors.stampRed, fontFamily: fonts.monoBold },
  hold: { fontFamily: fonts.mono, fontSize: 8, color: colors.textMuted, letterSpacing: 1, textAlign: 'right' },
  sectionNote: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, fontStyle: 'italic', marginTop: spacing.xs },
});
