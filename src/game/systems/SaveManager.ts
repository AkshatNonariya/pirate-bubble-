
export interface SaveData {
  version: number;
  coins: number;
  maxUnlockedLevel: number;
  currentLevel: number;
  lastDailyClaim: string | null;
  upgrades: {
    projectileSpeed: number;
    laserSight: number;
  };
  settings: {
    muted: boolean;
    musicMuted: boolean;
    vibration: boolean;
  };
  lives: {
    count: number;
    lastRegen: number;
  };
}

const DEFAULT_SAVE: SaveData = {
  version: 1,
  coins: 500,
  maxUnlockedLevel: 1,
  currentLevel: 1,
  lastDailyClaim: null,
  upgrades: {
    projectileSpeed: 0,
    laserSight: 0,
  },
  settings: {
    muted: false,
    musicMuted: false,
    vibration: true,
  },
  lives: {
    count: 5,
    lastRegen: Date.now(),
  },
};

export class SaveManager {
  private static STORAGE_KEY = 'pirate_bubble_shooter_save';

  static load(): SaveData {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (!data) return this.migrateLegacy();

      let parsed: any;
      try {
        parsed = JSON.parse(data);
      } catch (e) {
        console.error("SaveManager: JSON Parse error on load", e);
        return this.migrateLegacy();
      }
      
      // Basic validation and merging with defaults for new fields
      if (!parsed || typeof parsed !== 'object') {
        return DEFAULT_SAVE;
      }

      // Robust field validation to prevent NaN or undefined crashes
      const validated: SaveData = {
        version: typeof parsed.version === 'number' ? parsed.version : DEFAULT_SAVE.version,
        coins: typeof parsed.coins === 'number' ? Math.max(0, parsed.coins) : DEFAULT_SAVE.coins,
        maxUnlockedLevel: typeof parsed.maxUnlockedLevel === 'number' ? Math.max(1, parsed.maxUnlockedLevel) : DEFAULT_SAVE.maxUnlockedLevel,
        currentLevel: typeof parsed.currentLevel === 'number' ? Math.max(1, parsed.currentLevel) : DEFAULT_SAVE.currentLevel,
        lastDailyClaim: typeof parsed.lastDailyClaim === 'string' ? parsed.lastDailyClaim : DEFAULT_SAVE.lastDailyClaim,
        upgrades: {
            projectileSpeed: (parsed.upgrades && typeof parsed.upgrades.projectileSpeed === 'number') ? Math.min(5, Math.max(0, parsed.upgrades.projectileSpeed)) : DEFAULT_SAVE.upgrades.projectileSpeed,
            laserSight: (parsed.upgrades && typeof parsed.upgrades.laserSight === 'number') ? Math.min(3, Math.max(0, parsed.upgrades.laserSight)) : DEFAULT_SAVE.upgrades.laserSight,
        },
        settings: {
            muted: (parsed.settings && typeof parsed.settings.muted === 'boolean') ? parsed.settings.muted : DEFAULT_SAVE.settings.muted,
            musicMuted: (parsed.settings && typeof parsed.settings.musicMuted === 'boolean') ? parsed.settings.musicMuted : DEFAULT_SAVE.settings.musicMuted,
            vibration: (parsed.settings && typeof parsed.settings.vibration === 'boolean') ? parsed.settings.vibration : DEFAULT_SAVE.settings.vibration,
        },
        lives: {
            count: (parsed.lives && typeof parsed.lives.count === 'number') ? Math.min(5, Math.max(0, parsed.lives.count)) : DEFAULT_SAVE.lives.count,
            lastRegen: (parsed.lives && typeof parsed.lives.lastRegen === 'number') ? parsed.lives.lastRegen : DEFAULT_SAVE.lives.lastRegen,
        }
      };

      return validated;
    } catch (e) {
      console.error("SaveManager: Failed to load save, using defaults", e);
      return DEFAULT_SAVE;
    }
  }

  /**
   * Migrates data from older disparate localStorage keys to the unified SaveData system
   */
  private static migrateLegacy(): SaveData {
    const save = { ...DEFAULT_SAVE };
    
    // Check legacy coins
    const coins = localStorage.getItem('coins');
    if (coins) save.coins = parseInt(coins, 10);
    
    // Check legacy level
    const currentLevel = localStorage.getItem('current_level');
    if (currentLevel) save.currentLevel = parseInt(currentLevel, 10);
    
    const maxUnlocked = localStorage.getItem('max_unlocked_level');
    if (maxUnlocked) save.maxUnlockedLevel = parseInt(maxUnlocked, 10);
    
    // Check legacy daily claim
    const lastDaily = localStorage.getItem('last_daily_claim');
    if (lastDaily) save.lastDailyClaim = lastDaily;
    
    // Check legacy sound
    const muted = localStorage.getItem('pirate_muted');
    if (muted) save.settings.muted = muted === 'true';
    
    // Check legacy upgrades
    const upgradesData = localStorage.getItem('celestial_spirits_upgrades');
    if (upgradesData) {
        try {
            const up = JSON.parse(upgradesData);
            save.upgrades = { ...save.upgrades, ...up };
        } catch(e) {}
    }

    // Save newly migrated data
    this.save(save);
    return save;
  }

  static save(data: SaveData) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("SaveManager: Failed to save data", e);
    }
  }

  static update(patch: Partial<SaveData> | ((curr: SaveData) => SaveData)) {
    const current = this.load();
    const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch };
    this.save(next);
    return next;
  }

  static reset() {
    localStorage.removeItem(this.STORAGE_KEY);
    // Also clear legacy keys just in case
    localStorage.removeItem('coins');
    localStorage.removeItem('current_level');
    localStorage.removeItem('max_unlocked_level');
    localStorage.removeItem('last_daily_claim');
    localStorage.removeItem('pirate_muted');
    localStorage.removeItem('celestial_spirits_upgrades');
    return DEFAULT_SAVE;
  }
}
