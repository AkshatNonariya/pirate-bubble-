import { GAME_CONFIG } from '../constants';
import { SaveManager } from './SaveManager';

export class LivesManager {
  static getLives(): number {
    return SaveManager.load().lives.count;
  }

  static setLives(count: number) {
    SaveManager.update(curr => ({
      ...curr,
      lives: { ...curr.lives, count }
    }));
  }

  static useLife(): boolean {
    const lives = this.getLives();
    if (lives > 0) {
      this.setLives(lives - 1);
      return true;
    }
    return false;
  }

  static updateRegen(): number {
    const data = SaveManager.load();
    const lives = data.lives.count;
    if (lives >= GAME_CONFIG.MAX_LIVES) return lives;

    const lastRegen = data.lives.lastRegen;
    const now = Date.now();
    const elapsed = now - lastRegen;
    
    if (elapsed >= GAME_CONFIG.REGEN_TIME) {
      const regenCount = Math.floor(elapsed / GAME_CONFIG.REGEN_TIME);
      const newLives = Math.min(GAME_CONFIG.MAX_LIVES, lives + regenCount);
      const newLastRegen = lastRegen + regenCount * GAME_CONFIG.REGEN_TIME;
      
      SaveManager.update({
        lives: { count: newLives, lastRegen: newLastRegen }
      });
      
      return newLives;
    }
    
    return lives;
  }

  static getTimeToNextLife(): number {
    const data = SaveManager.load();
    const lives = data.lives.count;
    if (lives >= GAME_CONFIG.MAX_LIVES) return 0;

    const lastRegen = data.lives.lastRegen;
    const now = Date.now();
    const elapsed = now - lastRegen;
    return Math.max(0, GAME_CONFIG.REGEN_TIME - elapsed);
  }
}
