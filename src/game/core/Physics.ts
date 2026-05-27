import { Bubble } from './Bubble';
import { GridManager } from './GridManager';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  BUBBLE_RADIUS, 
  BUBBLE_DIAMETER 
} from '../constants';

export class Physics {
  static checkCollision(projectile: Bubble, grid: GridManager): { hit: boolean; row: number; col: number } {
    if (!projectile || !grid) return { hit: false, row: -1, col: -1 };

    // Check side walls with radius
    if (projectile.x - BUBBLE_RADIUS <= 0) {
      projectile.x = BUBBLE_RADIUS;
      projectile.velocity.x = Math.abs(projectile.velocity.x); // Ensure it moves right
    } else if (projectile.x + BUBBLE_RADIUS >= CANVAS_WIDTH) {
      projectile.x = CANVAS_WIDTH - BUBBLE_RADIUS;
      projectile.velocity.x = -Math.abs(projectile.velocity.x); // Ensure it moves left
    }

    // Check top wall
    if (projectile.y - BUBBLE_RADIUS <= 0) {
      const gridPos = grid.getGridPos(projectile.x, projectile.y);
      const slot = grid.getNearestEmptySlot(projectile.x, projectile.y, 0, gridPos.col);
      return { hit: true, row: slot.row, col: slot.col };
    }

    // Check grid collision
    const gridPos = grid.getGridPos(projectile.x, projectile.y);
    const searchRadius = 2;
    
    for (let r = Math.max(0, gridPos.row - searchRadius); r <= Math.min(grid.rows - 1, gridPos.row + searchRadius); r++) {
      for (let c = Math.max(0, gridPos.col - searchRadius); c <= Math.min(grid.cols - 1, gridPos.col + searchRadius); c++) {
        const target = grid.grid[r][c];
        if (target) {
          const dx = projectile.x - target.x;
          const dy = projectile.y - target.y;
          const distSq = dx * dx + dy * dy;
          
          if (distSq < BUBBLE_DIAMETER * BUBBLE_DIAMETER * 0.85) {
            const slot = grid.getNearestEmptySlot(projectile.x, projectile.y, r, c);
            return { hit: true, row: slot.row, col: slot.col };
          }
        }
      }
    }

    // Defensive check
    if (projectile.y > CANVAS_HEIGHT || projectile.y < -100 || projectile.x < -100 || projectile.x > CANVAS_WIDTH + 100) {
      return { hit: true, row: 0, col: gridPos.col }; 
    }

    return { hit: false, row: -1, col: -1 };
  }

  static getTrajectory(startX: number, startY: number, angle: number, grid: GridManager, speed: number = 15, maxPoints: number = 200): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    let currX = startX;
    let currY = startY;
    let vx = Math.cos(angle) * speed;
    let vy = Math.sin(angle) * speed;

    const dt = 1; // 1 step per "frame" unit

    for (let i = 0; i < maxPoints; i++) {
      currX += vx * dt;
      currY += vy * dt;

      // Wall reflections
      if (currX - BUBBLE_RADIUS <= 0) {
        currX = BUBBLE_RADIUS;
        vx = Math.abs(vx);
      } else if (currX + BUBBLE_RADIUS >= CANVAS_WIDTH) {
        currX = CANVAS_WIDTH - BUBBLE_RADIUS;
        vx = -Math.abs(vx);
      }

      points.push({ x: currX, y: currY });

      // Collision checks
      let hit = false;
      if (currY - BUBBLE_RADIUS <= 0) {
        hit = true;
      } else {
        const gridPos = grid.getGridPos(currX, currY);
        const searchRadius = 2;
        for (let r = Math.max(0, gridPos.row - searchRadius); r <= Math.min(grid.rows - 1, gridPos.row + searchRadius); r++) {
          for (let c = Math.max(0, gridPos.col - searchRadius); c <= Math.min(grid.cols - 1, gridPos.col + searchRadius); c++) {
            const target = grid.grid[r][c];
            if (target) {
              const dx = currX - target.x;
              const dy = currY - target.y;
              if (dx * dx + dy * dy < BUBBLE_DIAMETER * BUBBLE_DIAMETER * 0.85) {
                hit = true;
                break;
              }
            }
          }
          if (hit) break;
        }
      }
      if (hit) break;
    }

    return points;
  }
}
