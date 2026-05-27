import { ASSETS } from '../game/constants';
import { SaveManager } from '../game/systems/SaveManager';

class SoundService {
  private audioContext: AudioContext | null = null;
  private muted: boolean = false;
  private sounds: Map<string, AudioBuffer> = new Map();

  constructor() {
    this.muted = SaveManager.load().settings.muted;
  }

  private initContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  async preload() {
    // In a real app, we would fetch and decode audio data
    // For this build, we'll use procedural synthesis for instant feedback
    console.log("SoundService: Preloading sound assets...");
  }

  toggleMute() {
    this.muted = !this.muted;
    SaveManager.update(curr => ({
      ...curr,
      settings: { ...curr.settings, muted: this.muted }
    }));
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  play(type: keyof typeof ASSETS.SOUNDS) {
    if (this.muted) return;
    this.initContext();
    if (!this.audioContext) return;

    try {
      switch (type) {
        case 'SHOOT':
          this.playProceduralShoot();
          break;
        case 'POP':
          this.playProceduralPop();
          break;
        case 'COMBO':
          this.playProceduralCombo();
          break;
        case 'CLICK':
          this.playProceduralClick();
          break;
      }
    } catch (e) {
      console.warn("Audio Context error:", e);
    }
  }

  private playProceduralShoot() {
    const ctx = this.audioContext!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }

  private playProceduralPop() {
    const ctx = this.audioContext!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600 + Math.random() * 200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  }

  private playProceduralCombo() {
    const ctx = this.audioContext!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.2);
    
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  private playProceduralClick() {
    const ctx = this.audioContext!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, ctx.currentTime);
    
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.02);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.02);
  }
}

export const soundService = new SoundService();
