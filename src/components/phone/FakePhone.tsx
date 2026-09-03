import { FontAwesome5 } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAsset } from '../../assets/registry';
import type { PhoneDevice } from '../../data/caseSchema';
import { useCaseStore } from '../../stores/caseStore';
import { useEvidenceStore } from '../../stores/evidenceStore';
import { colors, fonts, spacing } from '../../theme';
import { ClueCollectorProvider } from './ClueCollector';
import { LockScreen, type LockNotification } from './LockScreen';
import { PasscodeScreen } from './PasscodeScreen';
import { PhoneHome } from './PhoneHome';
import { PhoneStatusBar } from './PhoneStatusBar';
import type { PhoneAppKey } from './phoneAppMeta';
import { BrowserHistoryApp } from './apps/BrowserHistoryApp';
import { CallLogApp } from './apps/CallLogApp';
import { MapsApp } from './apps/MapsApp';
import { MessagesApp } from './apps/MessagesApp';
import { NotesApp } from './apps/NotesApp';
import { PhotosApp } from './apps/PhotosApp';
import { VaultApp } from './apps/VaultApp';

interface Props {
  phone: PhoneDevice;
  ownerName: string;
  onExit: () => void;
}

type Screen = 'home' | PhoneAppKey;

function buildNotifications(phone: PhoneDevice): LockNotification[] {
  const out: LockNotification[] = [];
  phone.apps.messages?.forEach((t) =>
    t.thread.filter((m) => m.isClue).forEach((m) =>
      out.push({ app: 'Messages', icon: 'comment', color: '#34C759', title: t.contact, body: m.text, time: m.time.split(' ').slice(-2).join(' ') })),
  );
  phone.apps.callLog?.filter((c) => c.isClue).forEach((c) =>
    out.push({ app: 'Phone', icon: 'phone-alt', color: '#FF3B30', title: 'Missed Call', body: c.name, time: c.time.split(' ').slice(-2).join(' ') }));
  return out.slice(0, 3);
}

export function FakePhone({ phone, ownerName, onExit }: Props) {
  const insets = useSafeAreaInsets();
  const activeCaseId = useCaseStore((s) => s.activeCaseId);
  const unlockDevice = useCaseStore((s) => s.unlockDevice);
  // once cracked, this phone stays open across sessions (local + cloud synced)
  const alreadyOpen = useCaseStore((s) => (activeCaseId ? !!s.unlocked[activeCaseId]?.phone : false));
  const needsCode = !!phone.passcode;
  const [locked, setLocked] = useState(!alreadyOpen);
  const [authed, setAuthed] = useState(alreadyOpen || !needsCode);

  // persist the unlock the moment the player is fully past lock + passcode
  useEffect(() => {
    if (!locked && authed && activeCaseId) unlockDevice(activeCaseId, 'phone');
  }, [locked, authed, activeCaseId, unlockDevice]);
  const [view, setView] = useState<Screen>('home');
  const clueCount = useEvidenceStore((s) => s.collectedClueIds.length);
  const apps = phone.apps;
  const wallpaper = getAsset(phone.wallpaper);
  const home = () => setView('home');

  const ty = useSharedValue(0);
  const h = useSharedValue(700);

  const onLayout = (e: LayoutChangeEvent) => { h.value = e.nativeEvent.layout.height; };

  const pan = Gesture.Pan()
    .enabled(locked)
    .onUpdate((e) => { ty.value = Math.min(0, e.translationY); })
    .onEnd((e) => {
      if (e.translationY < -90 || e.velocityY < -650) {
        ty.value = withTiming(-h.value, { duration: 320 }, (fin) => { if (fin) runOnJS(setLocked)(false); });
      } else {
        ty.value = withSpring(0, { damping: 18, stiffness: 170 });
      }
    });

  const lockStyle = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, -ty.value / h.value));
    return { transform: [{ translateY: ty.value }], opacity: 1 - p * 0.35 };
  });
  const homeBehindStyle = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, -ty.value / h.value));
    return { transform: [{ scale: 1.08 - 0.08 * p }], opacity: 0.45 + 0.55 * p };
  });

  const renderApp = () => {
    switch (view) {
      case 'messages': return <MessagesApp threads={apps.messages ?? []} onBack={home} />;
      case 'photos': return <PhotosApp photos={apps.photos ?? []} onBack={home} />;
      case 'maps': return <MapsApp entries={apps.maps ?? []} onBack={home} />;
      case 'notes': return <NotesApp notes={apps.notes ?? []} onBack={home} />;
      case 'callLog': return <CallLogApp calls={apps.callLog ?? []} onBack={home} />;
      case 'browserHistory': return <BrowserHistoryApp history={apps.browserHistory ?? []} onBack={home} />;
      case 'vault': return apps.vault ? <VaultApp vault={apps.vault} onBack={home} /> : null;
      default: return null;
    }
  };

  const overWallpaper = locked || !authed || view === 'home';

  return (
    <View style={styles.screen}>
      <ClueCollectorProvider>
        {/* Detective header */}
        <View style={[styles.header, { paddingTop: insets.top + spacing.xs }]}>
          <Pressable onPress={onExit} hitSlop={10} style={styles.exit}>
            <FontAwesome5 name="chevron-left" size={14} color={colors.accent} />
            <Text style={styles.exitText}>DEVICES</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{ownerName.toUpperCase()}'S PHONE</Text>
          <View style={styles.clueChip}>
            <FontAwesome5 name="search" size={10} color={colors.accent} />
            <Text style={styles.clueChipText}>{clueCount}</Text>
          </View>
        </View>

        {/* Full-bleed phone */}
        <View style={styles.phone} onLayout={onLayout}>
          {/* current screen (revealed behind the lock while unlocking) */}
          {locked ? (
            <Animated.View style={[StyleSheet.absoluteFill, homeBehindStyle]} pointerEvents="none">
              <PhoneHome apps={apps} wallpaper={wallpaper} onOpenApp={() => {}} />
            </Animated.View>
          ) : view === 'home' ? (
            <PhoneHome apps={apps} wallpaper={wallpaper} onOpenApp={(k) => setView(k)} />
          ) : (
            <View style={styles.appWrap}>{renderApp()}</View>
          )}

          {/* lock overlay */}
          {locked && (
            <GestureDetector gesture={pan}>
              <Animated.View style={[StyleSheet.absoluteFill, lockStyle]}>
                <LockScreen wallpaper={wallpaper} ownerName={ownerName} notifications={buildNotifications(phone)} date={phone.lockDate} memory={phone.lockMemory} />
              </Animated.View>
            </GestureDetector>
          )}

          {/* passcode gate — shown after the swipe, before the home screen */}
          {!locked && !authed && (
            <View style={StyleSheet.absoluteFill}>
              <PasscodeScreen
                expected={phone.passcode!}
                hint={phone.passcodeHint}
                ownerName={ownerName}
                wallpaper={wallpaper}
                memory={phone.lockMemory}
                onUnlocked={() => setAuthed(true)}
              />
            </View>
          )}

          {/* status bar */}
          <View style={styles.statusOverlay} pointerEvents="none">
            <PhoneStatusBar tint={overWallpaper ? 'light' : 'dark'} />
          </View>

          {/* home indicator */}
          {!locked && <View style={styles.homeIndicatorWrap} pointerEvents="none"><View style={styles.homeIndicator} /></View>}
        </View>
      </ClueCollectorProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: colors.bg, borderBottomWidth: 1, borderBottomColor: colors.border },
  exit: { flexDirection: 'row', alignItems: 'center', gap: 4, width: 86 },
  exitText: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.accent, letterSpacing: 1 },
  headerTitle: { fontFamily: fonts.display, fontSize: 15, color: colors.text, letterSpacing: 1.5 },
  clueChip: { flexDirection: 'row', alignItems: 'center', gap: 5, width: 86, justifyContent: 'flex-end' },
  clueChipText: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.text },
  phone: { flex: 1, backgroundColor: '#000', overflow: 'hidden' },
  appWrap: { flex: 1, paddingTop: 36 },
  statusOverlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  homeIndicatorWrap: { position: 'absolute', bottom: 6, left: 0, right: 0, alignItems: 'center' },
  homeIndicator: { width: 130, height: 5, borderRadius: 3, backgroundColor: 'rgba(120,120,120,0.6)' },
});
