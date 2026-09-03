import { FontAwesome5 } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../services/auth';
import { colors, fonts, spacing } from '../../theme';

/**
 * Email + password sign in / create account. Backed by /api/auth on our own server, with
 * no SMTP (email confirmation is off, so accounts are usable instantly).
 * "Continue offline" lets the app run on the local cache without an account.
 */
export function AuthScreen({ onSkip }: { onSkip?: () => void }) {
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!email.includes('@')) { setError('Enter a valid email.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setBusy(true); setError(null);
    const { error } = mode === 'in' ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (error) setError(error);
    // success → AuthProvider session changes and the gate swaps to the game.
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.screen}>
      <View style={[styles.inner, { paddingTop: insets.top + 56 }]}>
        <Text style={styles.brand}>SIGNAL</Text>
        <Text style={styles.tag}>DETECTIVE FILES</Text>

        <View style={styles.card}>
          <Text style={styles.title}>{mode === 'in' ? 'SIGN IN' : 'CREATE ACCOUNT'}</Text>
          <Text style={styles.sub}>{mode === 'in' ? 'Welcome back, Detective.' : 'Your progress syncs across devices.'}</Text>

          <View style={styles.field}>
            <FontAwesome5 name="envelope" size={14} color={colors.textMuted} />
            <TextInput
              value={email}
              onChangeText={(t) => { setEmail(t); setError(null); }}
              placeholder="you@email.com"
              placeholderTextColor={colors.textFaint}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
              editable={!busy}
            />
          </View>
          <View style={styles.field}>
            <FontAwesome5 name="lock" size={14} color={colors.textMuted} />
            <TextInput
              value={password}
              onChangeText={(t) => { setPassword(t); setError(null); }}
              placeholder="password"
              placeholderTextColor={colors.textFaint}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
              editable={!busy}
            />
          </View>

          <Pressable onPress={submit} disabled={busy} style={[styles.btn, busy && styles.btnBusy]}>
            {busy ? <ActivityIndicator color="#0A0A0F" /> : <Text style={styles.btnText}>{mode === 'in' ? 'SIGN IN' : 'CREATE ACCOUNT'}</Text>}
          </Pressable>

          <Pressable onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null); }} hitSlop={8}>
            <Text style={styles.link}>{mode === 'in' ? "New here? Create an account" : 'Have an account? Sign in'}</Text>
          </Pressable>

          {error && <Text style={styles.error}>{error}</Text>}
        </View>

        {onSkip && (
          <Pressable onPress={onSkip} hitSlop={8} style={styles.skip}>
            <Text style={styles.skipText}>Back</Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, paddingHorizontal: spacing.xl, alignItems: 'center' },
  brand: { fontFamily: fonts.display, fontSize: 52, color: colors.text, letterSpacing: 6 },
  tag: { fontFamily: fonts.mono, fontSize: 12, color: colors.accent, letterSpacing: 6, marginTop: -4 },
  card: { width: '100%', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.xl, marginTop: spacing.xxl, gap: spacing.md },
  title: { fontFamily: fonts.display, fontSize: 24, color: colors.text, letterSpacing: 2 },
  sub: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted },
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: spacing.md },
  input: { flex: 1, color: colors.text, fontFamily: fonts.mono, fontSize: 16, paddingVertical: spacing.md },
  btn: { backgroundColor: colors.accent, borderRadius: 6, paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.sm },
  btnBusy: { opacity: 0.7 },
  btnText: { fontFamily: fonts.display, fontSize: 17, color: '#0A0A0F', letterSpacing: 2 },
  link: { fontFamily: fonts.mono, fontSize: 12, color: colors.accent, textAlign: 'center', marginTop: spacing.xs },
  error: { fontFamily: fonts.mono, fontSize: 12, color: colors.stampRed, textAlign: 'center' },
  skip: { marginTop: spacing.xxl, padding: spacing.md },
  skipText: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted },
});
