import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import { Platform } from 'react-native';

export type SoundEffectName =
  | 'tick'
  | 'complete'
  | 'levelup'
  | 'timer'
  | 'slip';

const SOUND_ASSETS: Record<SoundEffectName, number> = {
  tick: require('../../assets/sounds/tick.wav'),
  complete: require('../../assets/sounds/complete.wav'),
  levelup: require('../../assets/sounds/levelup.wav'),
  timer: require('../../assets/sounds/timer.wav'),
  slip: require('../../assets/sounds/slip.wav'),
};

const SOUND_VOLUMES: Record<SoundEffectName, number> = {
  tick: 0.22,
  complete: 0.52,
  timer: 0.58,
  levelup: 0.62,
  slip: 0.36,
};

const playerCache: Partial<Record<SoundEffectName, AudioPlayer>> = {};
const playQueues: Partial<Record<SoundEffectName, Promise<void>>> = {};
let audioModePromise: Promise<void> | null = null;
let soundsEnabledGlobal = true;
let preloadStarted = false;

export function setSoundsEnabledGlobal(enabled: boolean): void {
  soundsEnabledGlobal = enabled;
}

export function getSoundsEnabledGlobal(): boolean {
  return soundsEnabledGlobal;
}

async function ensureAudioMode(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (!audioModePromise) {
    audioModePromise = setAudioModeAsync({
      // Allow UI chimes on vibrate/ringer-silent mode when the user explicitly keeps Sound Effects ON.
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    }).catch(() => {
      // Allow retry later if session configuration transiently failed.
      audioModePromise = null;
    });
  }
  await audioModePromise;
}

function getOrCreatePlayer(name: SoundEffectName): AudioPlayer {
  const existing = playerCache[name];
  if (existing) return existing;
  const player = createAudioPlayer(SOUND_ASSETS[name], {
    updateInterval: 250,
    keepAudioSessionActive: false,
  });
  player.loop = false;
  player.muted = false;
  player.volume = SOUND_VOLUMES[name];
  playerCache[name] = player;
  return player;
}

function recreatePlayer(name: SoundEffectName): AudioPlayer {
  const old = playerCache[name];
  if (old) {
    try {
      old.remove();
    } catch {
      // ignore
    }
    delete playerCache[name];
  }
  return getOrCreatePlayer(name);
}

async function waitForLoaded(player: AudioPlayer, timeoutMs = 450): Promise<void> {
  if (player.isLoaded) return;
  const start = Date.now();
  while (!player.isLoaded && Date.now() - start < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

/**
 * Pre-warms audio session & players once at startup so the very first habit check
 * plays cleanly with zero latency or dropped audio.
 */
export async function preloadSoundEffects(): Promise<void> {
  if (preloadStarted || Platform.OS === 'web' || !soundsEnabledGlobal) return;
  preloadStarted = true;
  try {
    await ensureAudioMode();
    for (const key of Object.keys(SOUND_ASSETS) as SoundEffectName[]) {
      getOrCreatePlayer(key);
    }
  } catch {
    preloadStarted = false;
  }
}

async function playInternal(name: SoundEffectName): Promise<void> {
  await ensureAudioMode();
  let player = getOrCreatePlayer(name);
  await waitForLoaded(player);

  try {
    if (player.playing) {
      player.pause();
    }
    player.muted = false;
    player.volume = SOUND_VOLUMES[name];
    await player.seekTo(0);
    player.play();
  } catch {
    // Recover from a stale native ExoPlayer / AVPlayer handle by recreating once.
    try {
      player = recreatePlayer(name);
      await waitForLoaded(player, 600);
      player.muted = false;
      player.volume = SOUND_VOLUMES[name];
      await player.seekTo(0);
      player.play();
    } catch {
      // Never interrupt UX if audio playback fails on simulator/web.
    }
  }
}

/**
 * Plays a pre-warmed chime with per-sound serialization so rapid taps never collide
 * on async `seekTo(0)` calls.
 */
export async function playSoundEffect(
  name: SoundEffectName,
  force = false,
): Promise<void> {
  if (!force && !soundsEnabledGlobal) return;
  if (Platform.OS === 'web') return;

  const prev = playQueues[name] ?? Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(() => {
      if (!force && !soundsEnabledGlobal) return;
      return playInternal(name);
    });
  playQueues[name] = next;
  await next;
}
