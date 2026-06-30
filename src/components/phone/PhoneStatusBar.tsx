import { FontAwesome5 } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

/** Fake iOS status bar. `tint` adapts to light wallpaper screens vs light app bgs. */
export function PhoneStatusBar({ tint = 'light' }: { tint?: 'light' | 'dark' }) {
  const c = tint === 'light' ? '#fff' : '#000';
  return (
    <View style={styles.bar} pointerEvents="none">
      <Text style={[styles.time, { color: c }]}>9:41</Text>
      <View style={styles.right}>
        <FontAwesome5 name="signal" size={11} color={c} />
        <FontAwesome5 name="wifi" size={12} color={c} />
        <FontAwesome5 name="battery-three-quarters" size={13} color={c} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 36, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { fontSize: 14, fontWeight: '700' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
