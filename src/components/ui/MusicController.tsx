import { useAudioPlayer } from 'expo-audio';
import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { useGameStore } from '../../stores/gameStore';

// The game's theme loop (added by the creator). Kept low under the UI.
const TRACK = require('../../../assets/music/theme.mp3');

// Route fragments that belong to an active investigation — the theme goes quiet
// here so the scene stays tense. Everywhere else (Home, Coins, Ranks, etc.) it plays.
const INVESTIGATION = ['/case/', '/devices', '/device/', '/evidence', '/interrogation', '/accusation'];

/**
 * Background music, gated on the Settings "Music" toggle AND the current route.
 * Renders nothing — loops the theme quietly in the lobby, pauses inside a case.
 */
export function MusicController() {
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const pathname = usePathname();
  const inInvestigation = INVESTIGATION.some((p) => pathname.includes(p));
  const player = useAudioPlayer(TRACK);

  useEffect(() => {
    player.loop = true;
    player.volume = 0.35;
  }, [player]);

  useEffect(() => {
    try {
      if (musicEnabled && !inInvestigation) player.play();
      else player.pause();
    } catch {
      // player not ready yet / platform quirk — ignore
    }
  }, [musicEnabled, inInvestigation, player]);

  return null;
}
