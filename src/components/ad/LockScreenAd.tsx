import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../../theme';

export interface AdNotification {
  app: string;
  icon: string;
  color: string;
  title: string;
  message: string;
  time: string;
}

interface Props {
  notifications: AdNotification[];
  tagline?: string;
}

/**
 * A hyper-real phone lock screen full of suspicious notifications — the core
 * "what happened here?" ad creative. Rendered at a 9:16-ish aspect and captured
 * to an image in the Ad Studio.
 */
export function LockScreenAd({ notifications, tagline = 'Can you solve it?' }: Props) {
  return (
    <View style={styles.frame}>
      {/* moody wallpaper */}
      <View style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, styles.glow]} />

      <View style={styles.clockBlock}>
        <Text style={styles.lock}>🔒</Text>
        <Text style={styles.time}>11:52</Text>
        <Text style={styles.date}>Tuesday, 12 October</Text>
      </View>

      <View style={styles.notifs}>
        {notifications.map((n, i) => (
          <View key={i} style={styles.notif}>
            <View style={[styles.appIcon, { backgroundColor: n.color }]}>
              <Text style={styles.appIconText}>{n.icon}</Text>
            </View>
            <View style={styles.notifBody}>
              <View style={styles.notifTop}>
                <Text style={styles.notifApp}>{n.app}</Text>
                <Text style={styles.notifTime}>{n.time}</Text>
              </View>
              <Text style={styles.notifTitle} numberOfLines={1}>
                {n.title}
              </Text>
              <Text style={styles.notifMsg} numberOfLines={2}>
                {n.message}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.brand}>SIGNAL</Text>
        <Text style={styles.tagline}>{tagline}</Text>
      </View>
    </View>
  );
}

/** Default suspicious notification set (works without any case data). */
export const DEFAULT_AD_NOTIFICATIONS: AdNotification[] = [
  {
    app: 'Messages',
    icon: '💬',
    color: '#34C759',
    title: 'Mark Harrison',
    message: 'Did you delete the photos?',
    time: 'now',
  },
  {
    app: 'Bank',
    icon: '🏦',
    color: '#30B0C7',
    title: 'Transaction Alert',
    message: '₹85,000 withdrawn · Highway 9 ATM',
    time: '2m ago',
  },
  {
    app: 'Maps',
    icon: '📍',
    color: '#5AA9E6',
    title: 'Location Shared',
    message: 'Arrived: Industrial Zone, 11:52 PM',
    time: '5m ago',
  },
];

const styles = StyleSheet.create({
  frame: {
    width: 300,
    aspectRatio: 9 / 16,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#07070D',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.lg,
  },
  glow: { backgroundColor: 'rgba(255,107,53,0.06)' },
  clockBlock: { alignItems: 'center', marginTop: spacing.md },
  lock: { fontSize: 16, opacity: 0.7 },
  time: { color: '#fff', fontSize: 64, fontWeight: '200', letterSpacing: 1 },
  date: { color: 'rgba(255,255,255,0.7)', fontSize: font.sm },
  notifs: { marginTop: spacing.xl, gap: spacing.sm },
  notif: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: 'rgba(40,40,55,0.72)',
    borderRadius: radius.lg,
    padding: spacing.sm,
  },
  appIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  appIconText: { fontSize: 18 },
  notifBody: { flex: 1 },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between' },
  notifApp: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: font.weightSemibold, textTransform: 'uppercase', letterSpacing: 0.5 },
  notifTime: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
  notifTitle: { color: '#fff', fontSize: font.sm, fontWeight: font.weightSemibold },
  notifMsg: { color: 'rgba(255,255,255,0.85)', fontSize: font.sm },
  footer: { marginTop: 'auto', alignItems: 'center', gap: 2 },
  brand: { color: colors.accent, fontSize: font.xl, fontWeight: font.weightBold, letterSpacing: 4 },
  tagline: { color: 'rgba(255,255,255,0.8)', fontSize: font.sm },
});
