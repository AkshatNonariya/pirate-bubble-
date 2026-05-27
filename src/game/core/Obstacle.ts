import { CANVAS_WIDTH, BUBBLE_RADIUS } from '../constants';

export class Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  direction: number = 1;

  constructor(y: number, width: number, height: number, speed: number) {
    this.x = Math.random() * (CANVAS_WIDTH - width);
    this.y = y;
    this.width = width;
    this.height = height;
    this.speed = speed;
  }

  update(dt: number) {
    this.x += this.speed * this.direction * dt;
    if (this.x <= 0 || this.x + this.width >= CANVAS_WIDTH) {
      this.direction *= -1;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.fillStyle = '#444';
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 10);
    ctx.fill();
    ctx.stroke();
    
    // Add some "tech" detail
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(this.x + 10, this.y + this.height / 2);
    ctx.lineTo(this.x + this.width - 10, this.y + this.height / 2);
    ctx.stroke();
    ctx.restore();
  }

  checkCollision(bubbleX: number, bubbleY: number): boolean {
    const closestX = Math.max(this.x, Math.min(bubbleX, this.x + this.width));
    const closestY = Math.max(this.y, Math.min(bubbleY, this.y + this.height));
    const dx = bubbleX - closestX;
    const dy = bubbleY - closestY;
    return (dx * dx + dy * dy) < (BUBBLE_RADIUS * BUBBLE_RADIUS);
  }
}
