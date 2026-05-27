import { Bubble } from '../core/Bubble';
import { BubbleColor, BubbleType, PARTICLE_CONFIG } from '../constants';

export enum ParticleType {
  SPARK,
  SMOKE,
  TEXT,
  POP
}

export class Particle {
  x: number = 0;
  y: number = 0;
  vx: number = 0;
  vy: number = 0;
  life: number = 0;
  maxLife: number = 0;
  color: string = '';
  active: boolean = false;
  type: ParticleType = ParticleType.POP;
  text: string = '';
  size: number = 2;

  init(x: number, y: number, color: string, type: ParticleType = ParticleType.POP, text: string = '', customSpeed?: number) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.text = text;
    this.active = true;
    this.color = color;

    const angle = Math.random() * Math.PI * 2;
    let speed = customSpeed || (Math.random() * PARTICLE_CONFIG.SPEED + 1);

    switch (type) {
      case ParticleType.SPARK:
        this.maxLife = 300 + Math.random() * 200;
        this.size = 1 + Math.random() * 2;
        break;
      case ParticleType.SMOKE:
        this.maxLife = 800 + Math.random() * 400;
        this.size = 4 + Math.random() * 6;
        speed *= 0.5;
        break;
      case ParticleType.TEXT:
        this.maxLife = 1000;
        this.vx = (Math.random() - 0.5) * 1;
        this.vy = -1.5 - Math.random() * 1;
        this.size = 16;
        break;
      default:
        this.maxLife = PARTICLE_CONFIG.LIFE;
        this.size = 2;
        break;
    }

    if (type !== ParticleType.TEXT) {
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
    }

    this.life = this.maxLife;
  }

  update(dt: number) {
    if (!this.active) return;
    const factor = dt * 60;
    
    this.x += this.vx * factor;
    this.y += this.vy * factor;
    
    if (this.type !== ParticleType.TEXT) {
      this.vy += (this.type === ParticleType.SMOKE ? -0.02 : 0.1) * factor; // Smoke rises, others fall
    }
    
    this.life -= dt * 1000;
    if (this.life <= 0) this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.active) return;
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = alpha;

    if (this.type === ParticleType.TEXT) {
      ctx.fillStyle = this.color;
      ctx.font = `bold ${this.size}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText(this.text, this.x, this.y);
      ctx.shadowBlur = 0;
    } else if (this.type === ParticleType.SMOKE) {
      ctx.fillStyle = this.color;
      const s = this.size * (1 + (1 - alpha));
      ctx.beginPath();
      ctx.arc(this.x, this.y, s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = this.color;
      ctx.fillRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size);
    }
    
    ctx.globalAlpha = 1;
  }
}

export class PoolManager {
  private static bubblePool: Bubble[] = [];
  private static particlePool: Particle[] = [];

  static getBubble(x: number, y: number, color: BubbleColor, row: number, col: number, type: BubbleType = 'NORMAL'): Bubble {
    if (this.bubblePool.length > 0) {
      const b = this.bubblePool.pop()!;
      b.reset(x, y, color, row, col, type);
      return b;
    }
    return new Bubble(x, y, color, row, col, type);
  }

  static releaseBubble(bubble: Bubble) {
    if (!bubble || bubble.isPooled) return;
    bubble.isPooled = true;
    this.bubblePool.push(bubble);
  }

  static getParticle(x: number, y: number, color: string, type: ParticleType = ParticleType.POP, text: string = '', speed?: number): Particle {
    if (this.particlePool.length > 0) {
      const p = this.particlePool.pop()!;
      p.init(x, y, color, type, text, speed);
      return p;
    }
    const p = new Particle();
    p.init(x, y, color, type, text, speed);
    return p;
  }

  static releaseParticle(particle: Particle) {
    if (!particle) return;
    particle.active = false;
    this.particlePool.push(particle);
  }

  static clearPools() {
    this.bubblePool.forEach(b => {
      // Clear references
      (b as any).id = '';
    });
    this.bubblePool = [];
    this.particlePool = [];
  }
}
