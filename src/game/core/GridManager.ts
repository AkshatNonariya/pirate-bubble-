import { Bubble } from './Bubble';
import { 
  HEX_WIDTH, 
  HEX_HEIGHT, 
  BUBBLE_RADIUS, 
  BUBBLE_DIAMETER,
  CANVAS_WIDTH, 
  BubbleColor, 
  COLORS,
  PLAYABLE_COLORS
} from '../constants';
import { PoolManager } from '../systems/PoolManager';

export class GridManager {
  grid: (Bubble | null)[][] = [];
  rows: number = 40;
  cols: number = 10;
  gridOffsetX: number = 0;

  constructor() {
    this.calculateOffset();
    this.initGrid();
  }

  calculateOffset() {
    // Max width of grid is cols * HEX_WIDTH + BUBBLE_RADIUS (for odd rows)
    const maxGridWidth = this.cols * HEX_WIDTH + BUBBLE_RADIUS;
    this.gridOffsetX = (CANVAS_WIDTH - maxGridWidth) / 2;
  }

  initGrid() {
    this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
  }

  clear(pool: typeof PoolManager) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c]) {
          pool.releaseBubble(this.grid[r][c]!);
          this.grid[r][c] = null;
        }
      }
    }
    this.initGrid();
  }

  getHexPos(row: number, col: number) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      // Return a theoretical position even if out of bounds for collision math
    }
    const offset = row % 2 === 0 ? 0 : BUBBLE_RADIUS;
    const x = col * BUBBLE_DIAMETER + BUBBLE_RADIUS + offset + this.gridOffsetX;
    const y = row * HEX_HEIGHT + BUBBLE_RADIUS;
    return { x, y };
  }

  getGridPos(x: number, y: number) {
    const row = Math.round((y - BUBBLE_RADIUS) / HEX_HEIGHT);
    const offset = row % 2 === 0 ? 0 : BUBBLE_RADIUS;
    const col = Math.round((x - BUBBLE_RADIUS - offset - this.gridOffsetX) / BUBBLE_DIAMETER);
    
    // Clamp to grid bounds
    const clampedRow = Math.max(0, Math.min(this.rows - 1, row));
    const clampedCol = Math.max(0, Math.min(this.cols - 1, col));
    
    // Hex refinement: find the absolute closest cell among neighbors
    let bestRow = clampedRow;
    let bestCol = clampedCol;
    const initialPos = this.getHexPos(clampedRow, clampedCol);
    let minDist = (x - initialPos.x) ** 2 + (y - initialPos.y) ** 2;

    const neighbors = [
        [0, -1], [0, 1], [-1, 0], [1, 0],
        [-1, clampedRow % 2 === 0 ? -1 : 1],
        [1, clampedRow % 2 === 0 ? -1 : 1]
    ];

    for (const [dr, dc] of neighbors) {
        const nr = clampedRow + dr;
        const nc = clampedCol + dc;
        if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
            const pos = this.getHexPos(nr, nc);
            const dist = (x - pos.x) ** 2 + (y - pos.y) ** 2;
            if (dist < minDist) {
                minDist = dist;
                bestRow = nr;
                bestCol = nc;
            }
        }
    }
    
    return { row: bestRow, col: bestCol };
  }

  addBubble(bubble: Bubble) {
    if (!bubble) return;
    
    const row = Math.max(0, Math.min(this.rows - 1, bubble.row));
    const col = Math.max(0, Math.min(this.cols - 1, bubble.col));
    
    if (this.grid[row][col]) {
      const alt = this.getNearestEmptySlot(bubble.x, bubble.y, row, col);
      bubble.row = alt.row;
      bubble.col = alt.col;
      const pos = this.getHexPos(alt.row, alt.col);
      bubble.x = pos.x;
      bubble.y = pos.y;
    }
    
    this.grid[bubble.row][bubble.col] = bubble;
  }

  getBubbleCount(): number {
    let count = 0;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c]) count++;
      }
    }
    return count;
  }

  getExistingColors(): BubbleColor[] {
    const colors = new Set<BubbleColor>();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const b = this.grid[r][c];
        if (b && b.type === 'NORMAL') {
          colors.add(b.color);
        }
      }
    }
    const colorList = Array.from(colors);
    return colorList.length > 0 ? colorList : PLAYABLE_COLORS;
  }

  getNeighbors(row: number, col: number): Bubble[] {
    const neighbors: Bubble[] = [];
    const parity = row % 2;
    // Standard Hex neighbors (Even-R staggered)
    const dirs = [
      [0, -1], [0, 1], // Left, Right
      [-1, 0], [1, 0], // Top-Same, Bottom-Same
      [-1, parity === 0 ? -1 : 1], // Top-Offset
      [1, parity === 0 ? -1 : 1]   // Bottom-Offset
    ];

    for (const [dr, dc] of dirs) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
        const b = this.grid[nr][nc];
        if (b) neighbors.push(b);
      }
    }
    return neighbors;
  }

  getEmptyNeighbors(row: number, col: number): { r: number, c: number }[] {
    const empty: { r: number, c: number }[] = [];
    const parity = row % 2;
    const dirs = [
      [0, -1], [0, 1], [-1, 0], [1, 0],
      [-1, parity === 0 ? -1 : 1],
      [1, parity === 0 ? -1 : 1]
    ];

    for (const [dr, dc] of dirs) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
        if (!this.grid[nr][nc]) {
          empty.push({ r: nr, c: nc });
        }
      }
    }
    return empty;
  }

  getNearestEmptySlot(x: number, y: number, hitRow: number, hitCol: number) {
    if (hitRow >= 0 && hitRow < this.rows && hitCol >= 0 && hitCol < this.cols && !this.grid[hitRow][hitCol]) {
      return { row: hitRow, col: hitCol };
    }

    const emptyNeighbors = this.getEmptyNeighbors(hitRow, hitCol);
    if (emptyNeighbors.length === 0) {
      let searchBest = { row: hitRow, col: hitCol };
      let searchMinDist = Infinity;
      for (let r = Math.max(0, hitRow - 1); r <= Math.min(this.rows - 1, hitRow + 1); r++) {
        for (let c = 0; c < this.cols; c++) {
          if (!this.grid[r][c]) {
            const pos = this.getHexPos(r, c);
            const d = (x - pos.x) ** 2 + (y - pos.y) ** 2;
            if (d < searchMinDist) {
              searchMinDist = d;
              searchBest = { row: r, col: c };
            }
          }
        }
      }
      return searchBest;
    }

    let bestR = emptyNeighbors[0].r;
    let bestC = emptyNeighbors[0].c;
    let minDist = Infinity;

    for (const slot of emptyNeighbors) {
      const pos = this.getHexPos(slot.r, slot.c);
      const distSq = (x - pos.x) ** 2 + (y - pos.y) ** 2;
      if (distSq < minDist) {
        minDist = distSq;
        bestR = slot.r;
        bestC = slot.c;
      }
    }

    return { row: bestR, col: bestC };
  }

  findMatches(startBubble: Bubble): Bubble[] {
    const matches = new Set<Bubble>();
    matches.add(startBubble);
    
    // 1. Initial Match (Color-based or special projectile)
    if (startBubble.type === 'BOMB') {
      this.getNeighbors(startBubble.row, startBubble.col).forEach(n => matches.add(n));
    } else if (startBubble.type === 'FIRE') {
      for (let c = 0; c < this.cols; c++) {
        const b = this.grid[startBubble.row][c];
        if (b) matches.add(b);
      }
    } else {
      // Normal or Rainbow matching
      const colorsToMatch = new Set<BubbleColor>();
      if (startBubble.type === 'RAINBOW') {
        this.getNeighbors(startBubble.row, startBubble.col).forEach(n => {
          if (n.type === 'NORMAL') colorsToMatch.add(n.color);
        });
      } else {
        colorsToMatch.add(startBubble.color);
      }

      colorsToMatch.forEach(targetColor => {
        const queue: Bubble[] = [startBubble];
        const visited = new Set<string>([`${startBubble.row},${startBubble.col}`]);

        while (queue.length > 0) {
          const current = queue.shift()!;
          const neighbors = this.getNeighbors(current.row, current.col);

          for (const neighbor of neighbors) {
            const key = `${neighbor.row},${neighbor.col}`;
            if (!visited.has(key)) {
              if (neighbor.color === targetColor || neighbor.type === 'RAINBOW') {
                visited.add(key);
                matches.add(neighbor);
                queue.push(neighbor);
              }
            }
          }
        }
      });
    }

    // 2. Direct Hit / Adjacency: If the start bubble was placed NEXT to a special bubble, it should trigger
    const initialNeighbors = this.getNeighbors(startBubble.row, startBubble.col);
    initialNeighbors.forEach(n => {
      if (n.type === 'BOMB' || n.type === 'FIRE' || n.type === 'GRAVITY') {
        matches.add(n);
      }
    });

    // 3. Chain Reaction expansion
    let changed = true;
    while (changed) {
      const initialSize = matches.size;
      const currentMatches = Array.from(matches);
      for (const m of currentMatches) {
        if (m.type === 'BOMB' || m.type === 'GRAVITY') {
            this.getNeighbors(m.row, m.col).forEach(n => matches.add(n));
        } else if (m.type === 'FIRE') {
            for (let c = 0; c < this.cols; c++) {
                const b = this.grid[m.row][c];
                if (b) matches.add(b);
            }
        }
      }
      changed = matches.size > initialSize;
    }

    return Array.from(matches);
  }

  findFloatingClusters(): Bubble[] {
    const connectedToTop = new Set<string>();
    const queue: { r: number; c: number }[] = [];

    // Start from top row
    for (let c = 0; c < this.cols; c++) {
      if (this.grid[0][c]) {
        connectedToTop.add(`0,${c}`);
        queue.push({ r: 0, c });
      }
    }

    while (queue.length > 0) {
      const { r, c } = queue.shift()!;
      const neighbors = this.getNeighbors(r, c);
      for (const n of neighbors) {
        const key = `${n.row},${n.col}`;
        if (!connectedToTop.has(key)) {
          connectedToTop.add(key);
          queue.push({ r: n.row, c: n.col });
        }
      }
    }

    const floating: Bubble[] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const b = this.grid[r][c];
        if (b && !connectedToTop.has(`${r},${c}`)) {
          floating.push(b);
          this.grid[r][c] = null;
        }
      }
    }
    return floating;
  }

  removeBubbles(bubbles: Bubble[]) {
    for (const b of bubbles) {
      this.grid[b.row][b.col] = null;
    }
  }
}
