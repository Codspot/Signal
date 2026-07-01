import { FontAwesome5 } from '@expo/vector-icons';
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { fonts, radius, spacing } from '../../theme';

export interface LockNotification {
  app: string;
  icon: React.ComponentProps<typeof FontAwesome5>['name'];
  color: string;
  title: string;
  body: string;
  time: string;
}

interface Props {
  wallpaper: ImageSourcePropType | null;
  ownerName: string;
  notifications: LockNotification[];
  date?: string;
  memory?: string;
}

/** Presentational iOS lock screen. The swipe-to-unlock animation is driven by
 *  the FakePhone shell (which reveals the home screen behind it). A `memory`
 *  caption frames the wallpaper as something personal — the emotional
 *  breadcrumb the passcode is built from. */
export function LockScreen({ wallpaper, ownerName, notifications, date, memory }: Props) {
  return (
    <View style={styles.fill}>
      {wallpaper ? (
        <Image source={wallpaper} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]} />
      )}
      <View style={styles.scrim} />

      <View style={styles.clockBlock}>
        <FontAwesome5 name="lock" size={14} color="rgba(255,255,255,0.85)" />
        <Text style={styles.time}>9:41</Text>
        <Text style={styles.date}>{date ?? 'Tuesday, 12 October'}</Text>
      </View>

      {memory && (
        <View style={styles.memory}>
          <FontAwesome5 name="image" size={10} color="rgba(255,255,255,0.85)" />
          <Text style={styles.memoryText}>{memory}</Text>
        </View>
      )}

      <View style={styles.notifs}>
        {notifications.map((n, i) => (
          <View key={i} style={styles.notif}>
            <View style={[styles.notifIcon, { backgroundColor: n.color }]}>
              <FontAwesome5 name={n.icon} size={14} color="#fff" />
            </View>
            <View style={styles.notifBody}>
              <View style={styles.notifTop}>
                <Text style={styles.notifApp}>{n.title}</Text>
                <Text style={styles.notifTime}>{n.time}</Text>
              </View>
              <Text style={styles.notifText} numberOfLines={2}>{n.body}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.hint}>
        <FontAwesome5 name="chevron-up" size={14} color="rgba(255,255,255,0.7)" />
        <Text style={styles.hintText}>Swipe up to examine {ownerName}'s phone</Text>
        <View style={styles.homeIndicator} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject },
  fallback: { backgroundColor: '#0E0E18' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5,5,12,0.32)' },
  clockBlock: { alignItems: 'center', marginTop: 60, gap: 2 },
  time: { color: '#fff', fontSize: 78, fontWeight: '200', letterSpacing: 1 },
  date: { color: 'rgba(255,255,255,0.9)', fontSize: 15 },
  memory: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 14, backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: 999 },
  memoryText: { color: 'rgba(255,255,255,0.95)', fontSize: 13, fontStyle: 'italic' },
  notifs: { marginTop: 'auto', marginBottom: 110, paddingHorizontal: spacing.md, gap: spacing.sm },
  notif: { flexDirection: 'row', gap: spacing.sm, backgroundColor: 'rgba(40,40,50,0.5)', borderRadius: radius.lg, padding: spacing.sm },
  notifIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  notifBody: { flex: 1 },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between' },
  notifApp: { color: '#fff', fontSize: 13, fontWeight: '700' },
  notifTime: { color: 'rgba(255,255,255,0.6)', fontSize: 12 },
  notifText: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 1 },
  hint: { position: 'absolute', bottom: spacing.md, left: 0, right: 0, alignItems: 'center', gap: spacing.sm },
  hintText: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontFamily: fonts.mono },
  homeIndicator: { width: 130, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.7)', marginTop: spacing.sm },
});
