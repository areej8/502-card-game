/**
 * Background music service: ONE looping player for the whole app.
 * Started once from the root layout and kept for the whole session.
 * The player lives on globalThis so hot reloads can't orphan it.
 * Mute pauses playback and zeroes the volume. Failures never break the game.
 */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useSyncExternalStore } from 'react';

const VOLUME = 0.35;
const store = globalThis as unknown as { __musicPlayer?: AudioPlayer | null; __musicMuted?: boolean };
const listeners = new Set<() => void>();

function applyMute() {
  const player = store.__musicPlayer;
  if (!player) return;
  const muted = !!store.__musicMuted;
  try {
    player.volume = muted ? 0 : VOLUME;
    player.muted = muted;
    if (muted) player.pause();
    else if (!player.playing) player.play();
  } catch {}
}

export function startMusic() {
  try {
    if (!store.__musicPlayer) {
      const player = createAudioPlayer(require('../../assets/audio/background-music.mp3'));
      player.loop = true;
      store.__musicPlayer = player;
    }
    applyMute();
  } catch {
    store.__musicPlayer = null;
  }
}

export function stopMusic() {
  try {
    store.__musicPlayer?.remove();
  } catch {}
  store.__musicPlayer = null;
}

export function setMusicMuted(value: boolean) {
  store.__musicMuted = value;
  applyMute();
  listeners.forEach((notify) => notify());
}

export function isMusicMuted() {
  return !!store.__musicMuted;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useMusicMuted() {
  return useSyncExternalStore(subscribe, isMusicMuted);
}