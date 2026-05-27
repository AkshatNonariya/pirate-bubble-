import { Bubble } from '../core/Bubble';
import { GridManager } from '../core/GridManager';
import { BubbleColor, PLAYABLE_COLORS, BubbleType, GAME_CONFIG } from '../constants';
import { PoolManager } from './PoolManager';

export interface LevelData {
  id: number;
  type: 'CLEAR_ALL' | 'SAVE_OBJECTS' | 'REACH_TOP';
  moves: number;
  targetScore: number;
}

export class LevelManager {
  currentLevel: number = 1;
  
  static loadLevel(levelId: number, gridManager: GridManager): LevelData {
    gridManager.initGrid();
    
    // Procedural generation based on levelId
    const rows = Math.min(25, 12 + Math.floor(levelId / 5));
    const cols = gridManager.cols;
    const moves = Math.max(15, 35 - Math.floor(levelId / 4));
    const targetScore = 2000 + levelId * 500;

    // Seeding based on levelId for deterministic result
    let seed = levelId + 100;
    const random = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
    
    const specialTypes: BubbleType[] = ['BOMB', 'FIRE', 'RAINBOW', 'GRAVITY', 'FREEZE'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // High level density increases with level
        const threshold = Math.max(0.1, 0.4 - levelId * 0.005);
        if (random() > threshold) {
          const isSpecial = random() < GAME_CONFIG.SPECIAL_BUBBLE_CHANCE;
          
          let color: BubbleColor;
          const neighbors = gridManager.getNeighbors(r, c);
          const validNeighborColors = neighbors
            .map(n => n.color)
            .filter(c => PLAYABLE_COLORS.includes(c));

          if (validNeighborColors.length > 0 && random() < 0.75) {
            color = validNeighborColors[Math.floor(random() * validNeighborColors.length)];
          } else {
            color = PLAYABLE_COLORS[Math.floor(random() * PLAYABLE_COLORS.length)];
          }

          const type = isSpecial ? specialTypes[Math.floor(random() * specialTypes.length)] : 'NORMAL';
          const pos = gridManager.getHexPos(r, c);
          const bubble = PoolManager.getBubble(pos.x, pos.y, color, r, c, type);
          gridManager.addBubble(bubble);
        }
      }
    }

    return {
      id: levelId,
      type: 'CLEAR_ALL',
      moves,
      targetScore
    };
  }
}
