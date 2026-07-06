import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useGameStore } from '../stores/gameStore';

export type SfxName = 'tap' | 'stamp' | 'unlock' | 'coin' | 'ping' | 'breakthrough';

/**
 * SFX registry. Drop short files in `assets/audio/` and uncomment the requires —
 * the system plays them the moment they exist, and stays silent (no crash) until
 * then. Keep clips tiny (<50 KB, mono, ~0.1–0.4 s) for snappy playback.
 */
const SOURCES: Partial<Record<SfxName, number>> = {
  // tap: require('../../assets/audio/tap.mp3'),
  // stamp: require('../../assets/audio/stamp.mp3'),
  // unlock: require('../../assets/audio/unlock.mp3'),
  // coin: require('../../assets/audio/coin.mp3'),
  // ping: require('../../assets/audio/ping.mp3'),
  // breakthrough: require('../../assets/audio/breakthrough.mp3'),
};

const cache: Partial<Record<SfxName, AudioPlayer>> = {};

/** Fire-and-forget SFX, gated on the Sound setting. No-op until a file exists. */
export function playSfx(name: SfxName) {
  if (!useGameStore.getState().soundEnabled) return;
  const src = SOURCES[name];
  if (src == null) return;
  try {
    let p = cache[name];
    if (!p) { p = createAudioPlayer(src); p.volume = 0.7; cache[name] = p; }
    p.seekTo(0);
    p.play();
  } catch {
    // audio not ready / platform quirk — ignore
  }
}

/** Crisp button "tick" — a light haptic (+ matching SFX if present). Gated on
 *  the Haptics / Sound settings. Call from any button's onPress. */
export function tap() {
  if (useGameStore.getState().hapticsEnabled) Haptics.selectionAsync().catch(() => {});
  playSfx('tap');
}
