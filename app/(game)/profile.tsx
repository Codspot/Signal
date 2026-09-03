import { FontAwesome5 } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/services/api';
import { useAuth } from '../../src/services/auth';
import { usePlayerStore } from '../../src/stores/playerStore';
import { colors, fonts, spacing } from '../../src/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, profile, configured, updateProfile, refreshProfile, signOut, deleteAccount } = useAuth();

  const confirmDelete = () => {
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account and all cloud data — progress, coins, rank, avatar and profile. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            const { error } = await deleteAccount();
            if (error) { Alert.alert('Delete failed', error); return; }
            router.replace('/(game)');
          },
        },
      ],
    );
  };
  const uid = session?.user.id ?? null;

  const totalScore = usePlayerStore((s) => s.totalScore);
  const casesSolved = usePlayerStore((s) => s.casesSolved);
  const dailyStreak = usePlayerStore((s) => s.dailyStreak);
  const rank = usePlayerStore((s) => s.rank());
  const setName = usePlayerStore((s) => s.setName);

  const [name, setLocalName] = useState(profile?.detective_name ?? usePlayerStore.getState().detectiveName);
  const [username, setUsername] = useState(profile?.username ?? '');
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [bust, setBust] = useState(0); // cache-buster for a freshly uploaded avatar

  // The profile can arrive after mount (async fetch) — sync the fields when the
  // account loads so they aren't stuck empty/stale.
  useEffect(() => {
    if (profile) { setLocalName(profile.detective_name); setUsername(profile.username ?? ''); }
  }, [profile?.id]);

  const avatarUri = profile?.avatar_url ? `${profile.avatar_url}${bust ? `?t=${bust}` : ''}` : null;

  const pickAvatar = async () => {
    if (!uid) { Alert.alert('Sign in first', 'Avatars are saved to your account.'); return; }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow photo access to set an avatar.'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7,
    });
    if (res.canceled || !res.assets[0]?.uri) return;
    const asset = res.assets[0];
    setUploading(true);
    try {
      const ext = (asset.uri.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z]/g, '') || 'jpg';
      // RN's fetch understands this {uri,name,type} shape as a file part.
      const form = new FormData();
      form.append('file', {
        uri: asset.uri,
        name: `avatar.${ext}`,
        type: asset.mimeType ?? `image/${ext}`,
      } as unknown as Blob);
      const { avatar_url } = await api.upload<{ avatar_url: string }>('/profile/avatar', form);
      // The server already stored it on the profile; refresh so the UI agrees,
      // and bust the local <Image> cache so the new photo shows immediately.
      await refreshProfile();
      setBust(Date.now());
      void avatar_url;
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? 'Could not upload avatar.');
    } finally {
      setUploading(false);
    }
  };

  const [saveError, setSaveError] = useState<string | null>(null);
  const save = async () => {
    const clean = name.trim() || 'Detective';
    setSaveError(null);
    const { error } = await updateProfile({ detective_name: clean, username: username.trim() || null });
    if (error) { setSaveError(error); return; }
    setName(clean); // keep local + cloud identical (no case divergence)
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topbar, { paddingTop: insets.top + spacing.xs }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}><FontAwesome5 name="arrow-left" size={18} color={colors.text} /></Pressable>
        <Text style={styles.title}>PROFILE</Text>
        <View style={{ width: 18 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        {/* Avatar */}
        <Pressable onPress={pickAvatar} style={styles.avatarWrap}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPh]}><FontAwesome5 name="user-secret" size={44} color="#6b6453" /></View>
          )}
          <View style={styles.camBadge}>
            {uploading ? <ActivityIndicator color="#0A0A0F" size="small" /> : <FontAwesome5 name="camera" size={12} color="#0A0A0F" />}
          </View>
        </Pressable>
        <Text style={styles.rankText}>{rank}</Text>

        {/* Stats */}
        <View style={styles.statsRow}>
          <Stat value={totalScore.toLocaleString()} label="SCORE" />
          <Stat value={`${casesSolved}`} label="SOLVED" />
          <Stat value={`${dailyStreak}`} label="STREAK" />
        </View>

        {/* Identity */}
        <View style={styles.card}>
          <Field label="DETECTIVE NAME">
            <TextInput value={name} onChangeText={setLocalName} style={styles.input} placeholder="Detective" placeholderTextColor={colors.textFaint} />
          </Field>
          <Field label="USERNAME">
            <TextInput value={username} onChangeText={(t) => setUsername(t.replace(/\s/g, ''))} autoCapitalize="none" style={styles.input} placeholder="username" placeholderTextColor={colors.textFaint} />
          </Field>
          <Field label="EMAIL">
            <Text style={styles.readonly}>{profile?.email ?? session?.user.email ?? 'offline mode'}</Text>
          </Field>
          <Pressable onPress={save} style={styles.saveBtn}>
            <Text style={styles.saveText}>{saved ? 'SAVED ✓' : 'SAVE'}</Text>
          </Pressable>
          {saveError && <Text style={styles.saveError}>{saveError}</Text>}
        </View>

        {!configured && (
          <Text style={styles.note}>Cloud not configured — playing offline. Stats stay on this device.</Text>
        )}
        {configured && !session && (
          <>
            <Text style={styles.note}>Playing offline. Sign in to sync your progress across devices.</Text>
            <Pressable onPress={() => router.push('/(game)/signin')} style={styles.signInBtn}>
              <FontAwesome5 name="sign-in-alt" size={14} color="#0A0A0F" />
              <Text style={styles.signInText}>SIGN IN / CREATE ACCOUNT</Text>
            </Pressable>
          </>
        )}

        {session && (
          <>
            <Pressable onPress={async () => { await signOut(); router.replace('/(game)'); }} style={styles.signOut}>
              <FontAwesome5 name="sign-out-alt" size={14} color={colors.stampRed} />
              <Text style={styles.signOutText}>SIGN OUT</Text>
            </Pressable>
            <Pressable onPress={confirmDelete} hitSlop={6} style={styles.deleteRow}>
              <Text style={styles.deleteText}>Delete my account &amp; data</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return <View style={styles.stat}><Text style={styles.statVal}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={styles.field}><Text style={styles.fieldLabel}>{label}</Text>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.text, letterSpacing: 3 },
  content: { padding: spacing.lg, alignItems: 'center', gap: spacing.md },
  avatarWrap: { marginTop: spacing.md },
  avatar: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: colors.accent },
  avatarPh: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  camBadge: { position: 'absolute', bottom: 2, right: 2, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.bg },
  rankText: { fontFamily: fonts.display, fontSize: 20, color: colors.accent, letterSpacing: 2 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: 8, paddingVertical: spacing.lg, borderWidth: 1, borderColor: colors.border },
  stat: { alignItems: 'center' },
  statVal: { fontFamily: fonts.display, fontSize: 24, color: colors.text },
  statLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 1, marginTop: 2 },
  card: { alignSelf: 'stretch', backgroundColor: colors.surface, borderRadius: 8, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  field: { gap: 4 },
  fieldLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 2 },
  input: { color: colors.text, fontFamily: fonts.monoBold, fontSize: 16, backgroundColor: colors.bg, borderRadius: 6, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderWidth: 1, borderColor: colors.border },
  readonly: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 14, paddingVertical: spacing.sm },
  saveBtn: { backgroundColor: colors.accent, borderRadius: 6, paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.xs },
  saveText: { fontFamily: fonts.display, fontSize: 15, color: '#0A0A0F', letterSpacing: 2 },
  saveError: { fontFamily: fonts.mono, fontSize: 12, color: colors.stampRed, textAlign: 'center' },
  note: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 12, textAlign: 'center', paddingHorizontal: spacing.lg },
  signInBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: 6, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, marginTop: spacing.xs },
  signInText: { fontFamily: fonts.display, fontSize: 14, color: '#0A0A0F', letterSpacing: 1 },
  signOut: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, padding: spacing.md },
  signOutText: { fontFamily: fonts.display, fontSize: 15, color: colors.stampRed, letterSpacing: 1 },
  deleteRow: { padding: spacing.sm },
  deleteText: { fontFamily: fonts.mono, fontSize: 12, color: colors.textFaint, textDecorationLine: 'underline' },
});
