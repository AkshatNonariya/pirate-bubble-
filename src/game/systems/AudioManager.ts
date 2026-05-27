import { ASSETS } from '../constants';
import { SaveManager } from './SaveManager';

export class AudioManager {
  private static sounds: Record<string, HTMLAudioElement> = {};
  private static music: HTMLAudioElement | null = null;
  private static comboLevel: number = 0;

  static init() {
    // Only initialize if we're in a browser
    if (typeof window === 'undefined') return;
    
    Object.entries(ASSETS.SOUNDS).forEach(([key, path]) => {
      this.sounds[key] = new Audio(path);
    });
  }

  static playSound(name: keyof typeof ASSETS.SOUNDS, volume: number = 1) {
    const settings = SaveManager.load().settings;
    if (settings.muted) return;

    const sound = this.sounds[name];
    if (sound) {
      sound.volume = volume;
      sound.currentTime = 0;
      sound.play().catch(() => {}); // Ignore errors from browsers blocking autoplay
    }
  }

  static playPop(combo: number = 1) {
    const settings = SaveManager.load().settings;
    if (settings.muted) return;

    const sound = this.sounds.POP;
    if (sound) {
      // Higher pitch for combos? 
      // Most browsers don't support playbackRate easily for small sounds without artifacts
      // but we can at least try to trigger it
      sound.currentTime = 0;
      sound.playbackRate = 1 + (Math.min(combo, 10) * 0.05);
      sound.play().catch(() => {});
    }
  }

  static playMusic(name: keyof typeof ASSETS.MUSIC) {
    const settings = SaveManager.load().settings;
    if (settings.musicMuted) return;

    if (this.music) {
      this.music.pause();
    }

    this.music = new Audio(ASSETS.MUSIC[name]);
    this.music.loop = true;
    this.music.volume = 0.4;
    this.music.play().catch(() => {});
  }

  static stopMusic() {
    if (this.music) {
      this.music.pause();
      this.music = null;
    }
  }
}
