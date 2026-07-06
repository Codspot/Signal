import { Component, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { captureError } from '../services/telemetry';
import { colors, fonts, spacing } from '../theme';

interface State { hasError: boolean }

/**
 * Catches render crashes anywhere below it and shows a themed recovery screen
 * instead of a white/blank crash — and reports the error to telemetry.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State { return { hasError: true }; }

  componentDidCatch(error: Error, info: { componentStack?: string }) {
    captureError(error, { componentStack: info?.componentStack });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={styles.wrap}>
        <Text style={styles.title}>THE TRAIL WENT COLD</Text>
        <Text style={styles.body}>Something went wrong. Your progress is saved — restart or try again to pick the case back up.</Text>
        <Pressable onPress={() => this.setState({ hasError: false })} style={styles.btn}>
          <Text style={styles.btnText}>TRY AGAIN</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.text, letterSpacing: 2, textAlign: 'center' },
  body: { fontFamily: fonts.mono, fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  btn: { backgroundColor: colors.accent, borderRadius: 6, paddingHorizontal: spacing.xxl, paddingVertical: spacing.md, marginTop: spacing.md },
  btnText: { fontFamily: fonts.display, fontSize: 16, color: '#0A0A0F', letterSpacing: 2 },
});
