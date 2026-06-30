import { useRouter } from 'expo-router';
import * as MediaLibrary from 'expo-media-library';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import {
  DEFAULT_AD_NOTIFICATIONS,
  LockScreenAd,
  type AdNotification,
} from '../../src/components/ad/LockScreenAd';
import { colors, font, radius, spacing } from '../../src/theme';

const ALT_NOTIFICATIONS: AdNotification[] = [
  { app: 'Messages', icon: '💬', color: '#34C759', title: 'Unknown Number', message: 'I saw what happened at the office', time: 'now' },
  { app: 'Notes', icon: '🗒️', color: '#FFC857', title: 'Reminder', message: 'Delete browser history before Tuesday', time: '1m ago' },
  { app: 'Phone', icon: '📞', color: '#30B0C7', title: 'Missed Call', message: 'Mark Harrison · 3 missed calls', time: '4m ago' },
];

const VARIANTS = [
  { label: 'The Withdrawal', notifications: DEFAULT_AD_NOTIFICATIONS, tagline: 'Can you solve it?' },
  { label: 'The Witness', notifications: ALT_NOTIFICATIONS, tagline: 'Everyone is hiding something.' },
];

export default function AdStudioScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const shotRef = useRef<View>(null);
  const [variant, setVariant] = useState(0);
  const [status, setStatus] = useState<string | null>(null);

  const save = async () => {
    try {
      setStatus('Capturing…');
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (!perm.granted) {
        setStatus('Gallery permission denied.');
        return;
      }
      const uri = await captureRef(shotRef, { format: 'png', quality: 1 });
      await MediaLibrary.saveToLibraryAsync(uri);
      setStatus('✓ Saved to your gallery');
    } catch (e) {
      setStatus('Could not save. Try again.');
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Ad Studio</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Text style={styles.hint}>
          Generate a lock-screen ad creative. Pick a variant, then save it to your
          gallery for UAC / Glance campaigns.
        </Text>

        {/* Capture target */}
        <View style={styles.previewWrap}>
          <View ref={shotRef} collapsable={false} style={styles.capture}>
            <LockScreenAd
              notifications={VARIANTS[variant].notifications}
              tagline={VARIANTS[variant].tagline}
            />
          </View>
        </View>

        {/* Variant switcher */}
        <View style={styles.variants}>
          {VARIANTS.map((v, i) => (
            <Pressable
              key={i}
              onPress={() => { setVariant(i); setStatus(null); }}
              style={[styles.variantBtn, variant === i && styles.variantActive]}
            >
              <Text style={[styles.variantText, variant === i && styles.variantTextActive]}>
                {v.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={save} style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}>
          <Text style={styles.saveText}>💾 SAVE TO GALLERY</Text>
        </Pressable>
        {status && <Text style={styles.status}>{status}</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  back: { color: colors.accent, fontSize: font.md, width: 60 },
  headerTitle: { color: colors.text, fontSize: font.md, fontWeight: font.weightBold },
  body: { padding: spacing.lg, gap: spacing.lg, alignItems: 'center' },
  hint: { color: colors.textMuted, fontSize: font.sm, textAlign: 'center', lineHeight: 20 },
  previewWrap: { alignItems: 'center', paddingVertical: spacing.sm },
  capture: { borderRadius: 28, overflow: 'hidden' },
  variants: { flexDirection: 'row', gap: spacing.sm },
  variantBtn: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  variantActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  variantText: { color: colors.textMuted, fontSize: font.sm },
  variantTextActive: { color: colors.accent, fontWeight: font.weightSemibold },
  saveBtn: { backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: spacing.lg, paddingHorizontal: spacing.xxl, alignItems: 'center', alignSelf: 'stretch' },
  pressed: { opacity: 0.85 },
  saveText: { color: '#0A0A0F', fontSize: font.md, fontWeight: font.weightBold, letterSpacing: 1 },
  status: { color: colors.text, fontSize: font.sm },
});
