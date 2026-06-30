import { FontAwesome5 } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { spacing } from '../../theme';

interface Props {
  title: string;
  onBack: () => void;
  accent?: string;
  bg?: string;
  largeTitle?: boolean;
  children: React.ReactNode;
}

/** Light iOS-style app scaffold: a nav bar with a back-to-home button and an
 *  optional large title, over a scrollable body. */
export function IOSScreen({ title, onBack, accent = '#007AFF', bg = '#fff', largeTitle = true, children }: Props) {
  return (
    <View style={[styles.screen, { backgroundColor: bg }]}>
      <View style={[styles.nav, { borderBottomColor: largeTitle ? 'transparent' : '#d8d8dc' }]}>
        <Pressable onPress={onBack} hitSlop={10} style={styles.back}>
          <FontAwesome5 name="chevron-left" size={16} color={accent} />
          <Text style={[styles.backText, { color: accent }]}>Home</Text>
        </Pressable>
        {!largeTitle && <Text style={styles.navTitle}>{title}</Text>}
        <View style={styles.back} />
      </View>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {largeTitle && <Text style={styles.largeTitle}>{title}</Text>}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  nav: { height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  back: { flexDirection: 'row', alignItems: 'center', gap: 3, width: 76 },
  backText: { fontSize: 16 },
  navTitle: { fontSize: 17, fontWeight: '700', color: '#000' },
  body: { paddingBottom: spacing.xxl },
  largeTitle: { fontSize: 32, fontWeight: '700', color: '#000', paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.sm },
});
