/**
 * Game constants and configuration
 */

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 800;
export const BUBBLE_RADIUS = 20;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const HEX_WIDTH = BUBBLE_DIAMETER;
export const HEX_HEIGHT = BUBBLE_DIAMETER * 0.866; // sin(60deg)

export const COLORS = {
  RED: '#FF3D3D',
  BLUE: '#3D8BFF',
  GREEN: '#3DFF8B',
  YELLOW: '#FFD700',
  PURPLE: '#A855F7',
  ORANGE: '#F97316',
  BOMB: '#1A1A1A',
  FIRE: '#EF4444',
  RAINBOW: '#FFFFFF'
};

export type BubbleColor = keyof typeof COLORS;

export const PLAYABLE_COLORS: BubbleColor[] = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE'];

export const SPECIAL_COLORS: BubbleColor[] = ['BOMB', 'FIRE', 'RAINBOW'];

export const BUBBLE_TYPES = {
  NORMAL: 'NORMAL',
  BOMB: 'BOMB',
  FIRE: 'FIRE',
  RAINBOW: 'RAINBOW',
  GRAVITY: 'GRAVITY',
  FREEZE: 'FREEZE',
  OBSTACLE: 'OBSTACLE'
} as const;

export type BubbleType = keyof typeof BUBBLE_TYPES;

export const GAME_CONFIG = {
  MAX_LIVES: 5,
  REGEN_TIME: 30 * 60 * 1000, 
  COMBO_TIMEOUT: 2000, 
  SHAKE_INTENSITY: 8,
  SHAKE_DURATION: 300,
  ALMOST_WIN_THRESHOLD: 5,
  OBSTACLE_SPEED: 100, 
  SPECIAL_BUBBLE_CHANCE: 0.1, // Increased for premium feel
  RECOVERY_ATTEMPTS: 3,
  UPGRADE_COSTS: {
    PROJECTILE_SPEED: 250,
    LASER_SIGHT: 500,
    BOMB_AMMO: 1000,
    FIRE_SHOT: 1500,
  },
  JUICE: {
    PARTICLE_COUNT: 12,
    FREEZE_FRAME_MS: 30,
    COIN_DROP_MIN: 5,
    COIN_DROP_MAX: 15,
  }
};

export const ASSETS = {
  IMAGES: {
    BACKGROUND: '/assets/pirate-bg.png'
  },
  SOUNDS: {
    SHOOT: '/sounds/shoot.mp3',
    POP: '/sounds/pop.mp3',
    COMBO: '/sounds/combo.mp3',
    WIN: '/sounds/win.mp3',
    LOSE: '/sounds/lose.mp3',
    CLICK: '/sounds/click.mp3'
  },
  MUSIC: {
    AMBIENT: '/music/pirate_ambient.mp3',
    VICTORY: '/music/victory.mp3'
  }
};

export const PARTICLE_CONFIG = {
  COUNT: 8,
  LIFE: 500,
  SPEED: 2
};

export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  WIN: 'WIN',
  GAMEOVER: 'GAMEOVER'
} as const;

export type GameState = keyof typeof GAME_STATES;
