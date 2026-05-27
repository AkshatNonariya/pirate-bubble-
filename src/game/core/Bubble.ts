import { BubbleColor, BubbleType, BUBBLE_RADIUS, COLORS, PLAYABLE_COLORS, SPECIAL_COLORS } from '../constants';

export class Bubble {
  id: string;
  x: number;
  y: number;
  color: BubbleColor;
  type: BubbleType;
  row: number;
  col: number;
  isPopping: boolean = false;
  popScale: number = 1;
  isFalling: boolean = false;
  isPooled: boolean = false;
  velocity: { x: number; y: number } = { x: 0, y: 0 };
  idleTime: number = Math.random() * Math.PI * 2;

  constructor(x: number, y: number, color: BubbleColor, row: number, col: number, type: BubbleType = 'NORMAL') {
    this.id = Math.random().toString(36).substr(2, 9);
    this.x = x;
    this.y = y;
    this.type = type;
    this.row = row;
    this.col = col;
    this.color = this.validateColor(color, type);
  }

  private validateColor(color: BubbleColor, type: BubbleType): BubbleColor {
    // Special bubbles have their own fixed colors or gradients
    if (type === 'BOMB') return 'BOMB';
    if (type === 'FIRE') return 'FIRE';
    if (type === 'RAINBOW') return 'RAINBOW';
    if (type === 'GRAVITY') return 'RAINBOW'; // Use rainbow as base
    if (type === 'FREEZE') return 'BLUE'; // Use blue as base
    
    // Normal or other bubbles must be from PLAYABLE_COLORS
    if (PLAYABLE_COLORS.includes(color)) {
      return color;
    }
    
    // If color is a special color but shouldn't be (e.g. for a NORMAL bubble), fallback
    if (SPECIAL_COLORS.includes(color)) {
      console.warn(`Attempted to use special color ${color} for ${type} bubble. Falling back to ${PLAYABLE_COLORS[0]}`);
      return PLAYABLE_COLORS[0];
    }

    if (COLORS[color]) {
        return color;
    }

    // Fallback to first playable color if invalid
    console.warn(`Invalid bubble color detected: ${color}. Falling back to ${PLAYABLE_COLORS[0]}`);
    return PLAYABLE_COLORS[0];
  }

  reset(x: number, y: number, color: BubbleColor, row: number, col: number, type: BubbleType = 'NORMAL') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.row = row;
    this.col = col;
    this.color = this.validateColor(color, type);
    this.isPopping = false;
    this.isPooled = false;
    this.popScale = 1;
    this.isFalling = false;
    this.velocity = { x: 0, y: 0 };
    this.idleTime = Math.random() * Math.PI * 2;
  }

  update(dt: number) {
    if (this.isFalling || !this.isPopping) {
        this.idleTime += dt * 2;
    }
    
    if (this.isFalling) {
      // Gravity: 1000 px/s^2. Initial velocities are ~300-600 px/s
      this.velocity.y += 1000 * dt; 
      this.x += this.velocity.x * dt;
      this.y += this.velocity.y * dt;
    }

    if (this.isPopping) {
      this.popScale -= dt * 8;
      if (this.popScale <= 0) {
        this.popScale = 0;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.color || !this.type) return;

    ctx.save();
    
    // Disable floating for moving bubbles to prevent ghosting/mismatch
    let floatY = 0;
    let floatX = 0;
    if (!this.isFalling && this.velocity.x === 0 && this.velocity.y === 0) {
        floatY = Math.sin(this.idleTime) * 2;
        floatX = Math.cos(this.idleTime * 0.7) * 1;
    }
    
    ctx.translate(this.x + floatX, this.y + floatY);
    ctx.scale(this.popScale, this.popScale);

    // Popping Flash
    if (this.isPopping) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath();
        ctx.arc(0, 0, BUBBLE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${this.popScale})`;
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
    }

    // Performance Pruning: Skip expensive shadows for popping bubbles or low scale
    if (this.popScale > 0.5 && !this.isFalling) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
    }

    // Pirate Theme Rendering
    if (this.type === 'BOMB') {
      this.drawPowderKeg(ctx);
    } else if (this.type === 'RAINBOW') {
      this.drawBlackPearl(ctx);
    } else if (this.type === 'GRAVITY') {
      this.drawMaelstrom(ctx);
    } else if (this.type === 'FREEZE') {
      this.drawCursedIce(ctx);
    } else {
      this.drawPirateOrb(ctx);
    }

    // High-End Glossy Reflection & Magical Shine
    if (this.type !== 'GRAVITY' && this.popScale > 0.1) {
      // Static Gloss
      ctx.beginPath();
      ctx.arc(-BUBBLE_RADIUS * 0.35, -BUBBLE_RADIUS * 0.35, BUBBLE_RADIUS * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fill();

      // Sweeping Shine Effect
      if (!this.isFalling && this.popScale >= 1) {
          const shineTime = (Date.now() % 3000) / 3000;
          if (shineTime < 0.2) {
              const shineX = -BUBBLE_RADIUS + (shineTime / 0.2) * BUBBLE_RADIUS * 2;
              ctx.save();
              ctx.beginPath();
              ctx.arc(0, 0, BUBBLE_RADIUS - 1, 0, Math.PI * 2);
              ctx.clip();
              
              const shineGrad = ctx.createLinearGradient(shineX - 10, -BUBBLE_RADIUS, shineX + 10, BUBBLE_RADIUS);
              shineGrad.addColorStop(0, 'rgba(255,255,255,0)');
              shineGrad.addColorStop(0.5, 'rgba(255,255,255,0.3)');
              shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
              
              ctx.fillStyle = shineGrad;
              ctx.fillRect(-BUBBLE_RADIUS, -BUBBLE_RADIUS, BUBBLE_RADIUS * 2, BUBBLE_RADIUS * 2);
              ctx.restore();
          }
      }

      // Inner Glow Edge
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(0, 0, BUBBLE_RADIUS - 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();
  }

  private drawPirateOrb(ctx: CanvasRenderingContext2D) {
    const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, BUBBLE_RADIUS);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.3, this.getColorHex());
    grad.addColorStop(1, '#000000');
    
    ctx.beginPath();
    ctx.arc(0, 0, BUBBLE_RADIUS - 1, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    
    // Subtle inner ring
    ctx.beginPath();
    ctx.arc(0, 0, BUBBLE_RADIUS * 0.7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawPowderKeg(ctx: CanvasRenderingContext2D) {
    // Barrel body
    ctx.fillStyle = '#4A2B10';
    ctx.fillRect(-BUBBLE_RADIUS * 0.8, -BUBBLE_RADIUS * 0.9, BUBBLE_RADIUS * 1.6, BUBBLE_RADIUS * 1.8);
    
    // Iron bands
    ctx.fillStyle = '#2F2F2F';
    ctx.fillRect(-BUBBLE_RADIUS * 0.8, -BUBBLE_RADIUS * 0.6, BUBBLE_RADIUS * 1.6, 4);
    ctx.fillRect(-BUBBLE_RADIUS * 0.8, BUBBLE_RADIUS * 0.3, BUBBLE_RADIUS * 1.6, 4);
    
    // Fuse
    ctx.beginPath();
    ctx.moveTo(0, -BUBBLE_RADIUS * 0.9);
    ctx.quadraticCurveTo(5, -BUBBLE_RADIUS * 1.2, 10, -BUBBLE_RADIUS * 1.1);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Spark
    ctx.beginPath();
    ctx.arc(10, -BUBBLE_RADIUS * 1.1, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
  }

  private drawBlackPearl(ctx: CanvasRenderingContext2D) {
    const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, BUBBLE_RADIUS);
    grad.addColorStop(0, '#606060');
    grad.addColorStop(0.5, '#1A1A1A');
    grad.addColorStop(1, '#000000');
    
    ctx.beginPath();
    ctx.arc(0, 0, BUBBLE_RADIUS - 1, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    
    // Iridescent sheen
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private drawMaelstrom(ctx: CanvasRenderingContext2D) {
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, BUBBLE_RADIUS);
    grad.addColorStop(0, '#000000');
    grad.addColorStop(0.7, '#1E3A8A');
    grad.addColorStop(1, '#000000');
    
    ctx.beginPath();
    ctx.arc(0, 0, BUBBLE_RADIUS - 1, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    
    // Swirl effect
    ctx.save();
    ctx.rotate(Date.now() / 200);
    ctx.beginPath();
    ctx.moveTo(-BUBBLE_RADIUS * 0.8, 0);
    ctx.quadraticCurveTo(0, -BUBBLE_RADIUS * 0.8, BUBBLE_RADIUS * 0.8, 0);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private drawCursedIce(ctx: CanvasRenderingContext2D) {
    const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, BUBBLE_RADIUS);
    grad.addColorStop(0, '#E0F2FE');
    grad.addColorStop(0.6, '#7DD3FC');
    grad.addColorStop(1, '#0EA5E9');
    
    ctx.beginPath();
    ctx.arc(0, 0, BUBBLE_RADIUS - 1, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    
    // Frost cracks
    ctx.beginPath();
    ctx.moveTo(-10, -10); ctx.lineTo(10, 10);
    ctx.moveTo(10, -10); ctx.lineTo(-10, 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private getColorHex(): string {
    return COLORS[this.color] as string;
  }
}
