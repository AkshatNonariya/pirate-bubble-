import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Star, Zap, AlertTriangle, Trophy } from 'lucide-react';
import { GridManager } from '../game/core/GridManager';
import { Bubble } from '../game/core/Bubble';
import { Physics } from '../game/core/Physics';
import { LevelManager } from '../game/systems/LevelManager';
import { UpgradesManager } from '../game/systems/UpgradesManager';
import { PoolManager, Particle, ParticleType } from '../game/systems/PoolManager';
import { AudioManager } from '../game/systems/AudioManager';
// @ts-ignore
import bgImageSource from '../assets/pirate-bg.png';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  COLORS, 
  PLAYABLE_COLORS,
  BUBBLE_RADIUS,
  BubbleColor,
  GameState,
  GAME_CONFIG,
  PARTICLE_CONFIG
} from '../game/constants';

interface GameCanvasProps {
  levelId: number;
  onWin: (score: number) => void;
  onGameOver: (score: number) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ levelId, onWin, onGameOver }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(25);
  const scoreRef = useRef(0);
  const movesRef = useRef(25);
  const [combo, setCombo] = useState(0);
  const [showAlmostWin, setShowAlmostWin] = useState(false);
  const [animateScore, setAnimateScore] = useState(false);
  const [animateMoves, setAnimateMoves] = useState(false);

  // Safe Defaults for Upgrades
  const shooterSpeed = useRef(UpgradesManager.getProjectileSpeedValue());
  const sightPoints = useRef(200 + UpgradesManager.getUpgrades().laserSight * 100);

  const gridManager = useRef(new GridManager());
  const projectile = useRef<Bubble | null>(null);
  const currentBubble = useRef<BubbleColor>('RED');
  const nextBubble = useRef<BubbleColor>('BLUE');
  const angle = useRef(-Math.PI / 2);
  const isShooting = useRef(false);
  const fallingBubbles = useRef<Bubble[]>([]);
  const poppingBubbles = useRef<Bubble[]>([]);
  const particles = useRef<Particle[]>([]);
  const shake = useRef(0);
  const recoil = useRef(0);
  const muzzleFlash = useRef(0);
  const freezeFrame = useRef(0);
  const pulse = useRef(0);
  const bgImage = useRef<HTMLImageElement | null>(null);
  const comboMultiplier = useRef(1);
  const lastMatchTime = useRef(0);
  const lastTimeRef = useRef(0);
  const memoizedBg = useRef<HTMLCanvasElement | null>(null);
  const dpr = useRef(window.devicePixelRatio || 1);
  const lastShotTime = useRef(0);
  const trajectoryCache = useRef<{ x: number; y: number }[]>([]);
  const lastTrajectoryAngle = useRef(0);
  const gridVersion = useRef(0);
  
  // Performance Cache: Reuse bubbles for preview to avoid pool churn in draw loop
  const currentBubblePreview = useRef<Bubble | null>(null);
  const nextBubblePreview = useRef<Bubble | null>(null);

  const getRandomColorFromGrid = () => {
    const existingColors = gridManager.current.getExistingColors();
    return existingColors[Math.floor(Math.random() * existingColors.length)];
  };

  const initLevel = () => {
    try {
      // 0. Clear all pools to ensure absolute clean state
      PoolManager.clearPools();

      // 1. Clear board grid and release bubbles to pool
      gridManager.current.clear(PoolManager);
      
      // Cleanup previews to avoid stale references
      currentBubblePreview.current = null;
      nextBubblePreview.current = null;
      
      const levelData = LevelManager.loadLevel(levelId, gridManager.current);
      const initialMoves = levelData.moves || 25;
      setMoves(initialMoves);
      movesRef.current = initialMoves;
      setScore(0);
      scoreRef.current = 0;
      setCombo(0);
      setGameState('PLAYING');
      setShowAlmostWin(false);
      
      currentBubble.current = getRandomColorFromGrid();
      nextBubble.current = getRandomColorFromGrid();
      
      // 2. Clear projectile and return to pool
      if (projectile.current) {
        PoolManager.releaseBubble(projectile.current);
        projectile.current = null;
      }
      isShooting.current = false;
      
      // 3. Clear all other entities and return to pool
      fallingBubbles.current.forEach(b => PoolManager.releaseBubble(b));
      fallingBubbles.current = [];
      
      poppingBubbles.current.forEach(b => PoolManager.releaseBubble(b));
      poppingBubbles.current = [];
      
      particles.current.forEach(p => PoolManager.releaseParticle(p));
      particles.current = [];
      
      // Reset visual states
      shake.current = 0;
      recoil.current = 0;
      muzzleFlash.current = 0;
      freezeFrame.current = 0;
      
      // Update upgrades
      shooterSpeed.current = UpgradesManager.getProjectileSpeedValue();
      sightPoints.current = 200 + UpgradesManager.getUpgrades().laserSight * 100;
    } catch (e) {
      console.error("GameCanvas: Failed to load level:", e);
    }
  };

  useEffect(() => {
    // Initialize Audio
    AudioManager.init();
    
    // Preload Pirate Background
    const img = new Image();
    img.src = bgImageSource;
    img.onload = () => { bgImage.current = img; };
    img.onerror = () => { console.warn("Failed to load premium background. Using fallback gradient."); };

    initLevel();

    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // High DPI Support
    const ctx = canvas.getContext('2d', { alpha: false }); // Optimization: disable alpha for main context if possible
    if (!ctx) return;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      
      const rect = parent.getBoundingClientRect();
      const displayWidth = Math.min(CANVAS_WIDTH, rect.width - 40);
      const displayHeight = (displayWidth / CANVAS_WIDTH) * CANVAS_HEIGHT;
      
      dpr.current = window.devicePixelRatio || 1;
      canvas.width = CANVAS_WIDTH * dpr.current;
      canvas.height = CANVAS_HEIGHT * dpr.current;
      canvas.style.width = `${displayWidth}px`;
      canvas.style.height = `${displayHeight}px`;
      ctx.scale(dpr.current, dpr.current);
      
      // Invalidate background cache on resize
      memoizedBg.current = null;
    };

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    let animationFrameId: number;
    let lastTime = performance.now();

    const update = (time: number) => {
      try {
        const dt = Math.min(0.1, (time - lastTime) / 1000); 
        lastTime = time;
        lastTimeRef.current = time;

        if (gameState !== 'PLAYING') {
          draw(time); // Still draw during pause/win
          animationFrameId = requestAnimationFrame(update);
          return;
        }

        if (freezeFrame.current > 0) {
          freezeFrame.current -= dt * 1000;
          draw(time);
          animationFrameId = requestAnimationFrame(update);
          return;
        }

        // Combo timeout
        if (time - lastMatchTime.current > GAME_CONFIG.COMBO_TIMEOUT) {
          setCombo(0);
          comboMultiplier.current = 1;
        }

        // Screen shake decay
        if (shake.current > 0) {
          shake.current -= dt * 20;
          if (shake.current < 0) shake.current = 0;
        }

        // Recoil decay
        if (recoil.current > 0) {
          recoil.current -= dt * 60;
          if (recoil.current < 0) recoil.current = 0;
        }

        // Muzzle flash decay
        if (muzzleFlash.current > 0) {
          muzzleFlash.current -= dt * 5;
          if (muzzleFlash.current < 0) muzzleFlash.current = 0;
        }

        // Pulse animation
        pulse.current = Math.sin(time / 500) * 0.5 + 0.5;

        if (isShooting.current && projectile.current) {
          // Frame-rate independent movement
          const moveSpeed = shooterSpeed.current * 60; // Base speed in px/s
          const steps = 4; // Sub-stepping for collision precision
          
          for (let s = 0; s < steps; s++) {
            if (!projectile.current) break;
            
            // Move based on the projectile's local velocity (which reflects after wall hits)
            projectile.current.x += (projectile.current.velocity.x * 60 * dt) / steps;
            projectile.current.y += (projectile.current.velocity.y * 60 * dt) / steps;

            // Out of bounds safety
            if (projectile.current.y > CANVAS_HEIGHT + 100 || projectile.current.x < -100 || projectile.current.x > CANVAS_WIDTH + 100) {
              PoolManager.releaseBubble(projectile.current);
              projectile.current = null;
              isShooting.current = false;
              break;
            }

            const collision = Physics.checkCollision(projectile.current, gridManager.current);
            if (collision.hit) {
              shake.current = GAME_CONFIG.SHAKE_INTENSITY;
              freezeFrame.current = GAME_CONFIG.JUICE.FREEZE_FRAME_MS;

              const pos = gridManager.current.getHexPos(collision.row, collision.col);
              projectile.current.x = pos.x;
              projectile.current.y = pos.y;
              projectile.current.row = collision.row;
              projectile.current.col = collision.col;
              projectile.current.velocity = { x: 0, y: 0 };
              
              gridManager.current.addBubble(projectile.current);
              
              const matches = gridManager.current.findMatches(projectile.current);

              if (matches.length >= 3 || projectile.current.type !== 'NORMAL') {
                gridManager.current.removeBubbles(matches);
                poppingBubbles.current.push(...matches);
                
                const currentCombo = combo + 1;
                setCombo(currentCombo);
                comboMultiplier.current = Math.min(5, 1 + currentCombo * 0.5);
                lastMatchTime.current = time;

                const points = Math.floor((matches.length * 10 + (projectile.current.type !== 'NORMAL' ? 50 : 0)) * comboMultiplier.current);
                
                AudioManager.playPop(currentCombo);

                matches.forEach((m, idx) => {
                  m.isPopping = true;
                  // Pop Particles
                  for (let i = 0; i < 8; i++) {
                    particles.current.push(PoolManager.getParticle(m.x, m.y, COLORS[m.color] || '#FFF', ParticleType.POP));
                  }
                  // Sparks
                  for (let i = 0; i < 4; i++) {
                    particles.current.push(PoolManager.getParticle(m.x, m.y, '#FFD700', ParticleType.SPARK));
                  }
                  
                  // Floating Score (only on the last bubble of cluster for clarity)
                  if (idx === matches.length - 1) {
                    particles.current.push(PoolManager.getParticle(m.x, m.y - 20, '#FFD700', ParticleType.TEXT, `+${points}`));
                    if (currentCombo > 1) {
                      particles.current.push(PoolManager.getParticle(m.x, m.y - 50, '#FF3D3D', ParticleType.TEXT, `COMBO X${currentCombo}!`, 2));
                    }
                  }
                });
                
                const floating = gridManager.current.findFloatingClusters();
                floating.forEach(f => {
                  f.isFalling = true;
                  f.velocity = { x: (Math.random() - 0.5) * 200, y: -200 };
                  // Falling smoke/dust
                  particles.current.push(PoolManager.getParticle(f.x, f.y, 'rgba(255,255,255,0.2)', ParticleType.SMOKE));
                });
                fallingBubbles.current.push(...floating);
                
                scoreRef.current += points;
                setScore(scoreRef.current);
                setAnimateScore(true);
                setTimeout(() => setAnimateScore(false), 300);

                if (currentCombo > 2) shake.current = GAME_CONFIG.SHAKE_INTENSITY * 1.5;

                const remaining = gridManager.current.getBubbleCount();
                if (remaining === 0) {
                  setGameState('WIN');
                  AudioManager.playSound('WIN');
                  // Victory burst
                  for (let i = 0; i < 30; i++) {
                    particles.current.push(PoolManager.getParticle(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, '#FFD700', ParticleType.SPARK, '', 5));
                  }
                  onWin(scoreRef.current);
                  projectile.current = null;
                  isShooting.current = false;
                  return; // EXIT EARLY ON WIN
                }
              }

              projectile.current = null;
              isShooting.current = false;
              
              if (gameState !== 'PLAYING') return; // Safety check if state changed during collision processing

              movesRef.current -= 1;
              setMoves(movesRef.current);
              setAnimateMoves(true);
              setTimeout(() => setAnimateMoves(false), 300);
              
              if (movesRef.current <= 0) {
                const remaining = gridManager.current.getBubbleCount();
                if (remaining <= GAME_CONFIG.ALMOST_WIN_THRESHOLD && remaining > 0) {
                  setShowAlmostWin(true);
                } else if (remaining > 0) {
                  setGameState('GAMEOVER');
                  AudioManager.playSound('LOSE');
                  shake.current = 15; // Dramatic shake on lose
                  onGameOver(scoreRef.current);
                }
              }
              
              currentBubble.current = nextBubble.current;
              nextBubble.current = getRandomColorFromGrid();
              break; 
            }
          }
        }

        // Update particles
        particles.current = particles.current.filter(p => {
          p.update(dt);
          if (!p.active) {
            PoolManager.releaseParticle(p);
            return false;
          }
          return true;
        });

        // Update falling bubbles
        fallingBubbles.current = fallingBubbles.current.filter(b => {
          b.update(dt);
          if (b.y > CANVAS_HEIGHT + 50) {
            PoolManager.releaseBubble(b);
            return false;
          }
          return true;
        });

        // Update popping bubbles
        poppingBubbles.current = poppingBubbles.current.filter(b => {
          b.update(dt);
          if (b.popScale <= 0) {
            PoolManager.releaseBubble(b);
            return false;
          }
          return true;
        });

        draw(time);
      } catch (e) {
        console.error("Game Loop Crash Prevented:", e);
        recoverGameState();
      }
      animationFrameId = requestAnimationFrame(update);
    };

    const recoverGameState = () => {
      console.log("Attempting Game State Recovery...");
      if (projectile.current) {
        PoolManager.releaseBubble(projectile.current);
        projectile.current = null;
      }
      isShooting.current = false;
      
      // Clear arrays to prevent memory buildup
      fallingBubbles.current.forEach(b => PoolManager.releaseBubble(b));
      fallingBubbles.current = [];
      poppingBubbles.current.forEach(b => PoolManager.releaseBubble(b));
      poppingBubbles.current = [];
      particles.current.forEach(p => PoolManager.releaseParticle(p));
      particles.current = [];

      // Ensure current and next bubbles are valid
      if (!PLAYABLE_COLORS.includes(currentBubble.current)) {
        currentBubble.current = getRandomColorFromGrid();
      }
      if (!PLAYABLE_COLORS.includes(nextBubble.current)) {
        nextBubble.current = getRandomColorFromGrid();
      }
    };

    const draw = (time: number) => {
      if (!ctx || !canvasRef.current) return;
      try {
        // High-performance background clearing
        bakeBackground(ctx);
        if (memoizedBg.current) {
          ctx.drawImage(memoizedBg.current, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          // Draw only the dynamic overlay if we're not just static
          drawPremiumBackground(ctx, time, false, true); 
        } else {
          ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          drawPremiumBackground(ctx, time);
        }
        
        if (shake.current > 0) {
          ctx.save();
          ctx.translate((Math.random() - 0.5) * shake.current, (Math.random() - 0.5) * shake.current);
        }
        
        // Ambient Particles
        if (Math.random() > 0.98 && particles.current.length < 50) {
          particles.current.push(PoolManager.getParticle(Math.random() * CANVAS_WIDTH, CANVAS_HEIGHT - 50, 'rgba(255, 255, 255, 0.1)'));
        }

        // Grid
        for (let r = 0; r < gridManager.current.rows; r++) {
          for (let c = 0; c < gridManager.current.cols; c++) {
            gridManager.current.grid[r][c]?.draw(ctx);
          }
        }

        // Trajectory
        if (!isShooting.current && gameState === 'PLAYING') {
          if (Math.abs(angle.current - lastTrajectoryAngle.current) > 0.001 || trajectoryCache.current.length === 0) {
            trajectoryCache.current = Physics.getTrajectory(
              CANVAS_WIDTH / 2, 
              CANVAS_HEIGHT - 60, 
              angle.current, 
              gridManager.current,
              shooterSpeed.current,
              sightPoints.current
            );
            lastTrajectoryAngle.current = angle.current;
          }
          
          // Draw as fading dots for premium feel
          trajectoryCache.current.forEach((p, i) => {
            if (i % 3 !== 0) return; // Skip dots for spacing
            const alpha = Math.max(0.05, 0.4 - (i / trajectoryCache.current.length) * 0.4);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Projectile
        projectile.current?.draw(ctx);

        // Falling, Popping, Particles
        fallingBubbles.current.forEach(b => b.draw(ctx));
        poppingBubbles.current.forEach(b => b.draw(ctx));
        particles.current.forEach(p => p.draw(ctx));

        drawCannon(ctx, time);

        if (shake.current > 0) {
          ctx.restore();
        }
      } catch (e) {
        console.error("Draw error:", e);
      }
    };

    animationFrameId = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [gameState, levelId]);

  const bakeBackground = (ctx: CanvasRenderingContext2D) => {
    if (!memoizedBg.current) {
      memoizedBg.current = document.createElement('canvas');
      memoizedBg.current.width = CANVAS_WIDTH * dpr.current;
      memoizedBg.current.height = CANVAS_HEIGHT * dpr.current;
      const bgCtx = memoizedBg.current.getContext('2d');
      if (bgCtx) {
        bgCtx.scale(dpr.current, dpr.current);
        // Draw the static parts
        drawPremiumBackground(bgCtx, 0, true); 
      }
    }
  };

  const handleWatchAd = () => {
    setShowAlmostWin(false);
    movesRef.current += 5;
    setMoves(movesRef.current);
    setGameState('PLAYING');
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = ('touches' in e ? e.touches[0].clientY : e.clientY) - rect.top;
    
    let newAngle = Math.atan2(y - (CANVAS_HEIGHT - 60), x - CANVAS_WIDTH / 2);
    
    // Restrict angle to upper semi-circle (with padding to prevent parallel shots)
    const padding = 0.2;
    if (newAngle > -padding) newAngle = -padding;
    if (newAngle < -Math.PI + padding) newAngle = -Math.PI + padding;
    
    angle.current = newAngle;
  };

  const handleClick = (e: React.PointerEvent) => {
    if (gameState !== 'PLAYING') return;

    // Only respond to main button (left click / touch)
    if (e.button !== 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicked near next bubble to swap
    const shooterX = CANVAS_WIDTH / 2;
    const shooterY = CANVAS_HEIGHT - 60;
    const previewX = shooterX + 80;
    const previewY = shooterY + 10;
    const distToPreview = Math.sqrt((x - previewX)**2 + (y - previewY)**2);

    if (distToPreview < 50) {
      handleSwap();
      return;
    }

    if (isShooting.current || movesRef.current <= 0) return;

    // Shot Cooldown Check (0.2s)
    if (performance.now() - lastShotTime.current < 200) return;
    lastShotTime.current = performance.now();

    projectile.current = PoolManager.getBubble(shooterX, shooterY, currentBubble.current, -1, -1);
    projectile.current.velocity = {
      x: Math.cos(angle.current) * shooterSpeed.current,
      y: Math.sin(angle.current) * shooterSpeed.current
    };
    isShooting.current = true;
    recoil.current = 20;
    muzzleFlash.current = 1;
    shake.current = 4;
    AudioManager.playSound('SHOOT');
    
    // Smoke & Spark particles for cannon
    const muzzleX = shooterX + Math.cos(angle.current) * 60;
    const muzzleY = shooterY + Math.sin(angle.current) * 60;
    
    for (let i = 0; i < 8; i++) {
        particles.current.push(PoolManager.getParticle(muzzleX, muzzleY, 'rgba(200, 200, 200, 0.4)', ParticleType.SMOKE));
        particles.current.push(PoolManager.getParticle(muzzleX, muzzleY, '#FFEDD5', ParticleType.SPARK, '', 3 + Math.random() * 4));
    }

    console.log(`Shot fired: color=${projectile.current.color}, angle=${angle.current.toFixed(2)}, speed=${shooterSpeed.current}`);
  };

  const drawPremiumBackground = (ctx: CanvasRenderingContext2D, time: number, staticOnly: boolean = false, dynamicOnly: boolean = false) => {
    if (bgImage.current) {
        if (!dynamicOnly) {
            ctx.drawImage(bgImage.current, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        }
        
        // Overlay a bit of mood
        const overlay = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        overlay.addColorStop(0, 'rgba(2, 6, 23, 0.2)');
        overlay.addColorStop(1, 'rgba(30, 27, 75, 0.4)');
        ctx.fillStyle = overlay;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        return;
    }

    // Fallback Gradient
    if (!dynamicOnly) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        skyGrad.addColorStop(0, '#020617'); // Darkest blue
        skyGrad.addColorStop(0.5, '#0f172a');
        skyGrad.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    if (staticOnly) {
       // 3. Ambient Vignette
       const vignette = ctx.createRadialGradient(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_WIDTH/4, CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_HEIGHT);
       vignette.addColorStop(0, 'rgba(0,0,0,0)');
       vignette.addColorStop(1, 'rgba(0,0,0,0.6)');
       ctx.fillStyle = vignette;
       ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
       return;
    }

    // 2. Parallax Sea
    ctx.save();
    const seaParallaxY = Math.sin(time * 0.0005) * 5;
    ctx.translate(0, seaParallaxY);
    
    // Distant Waves
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_HEIGHT - 100);
    for (let x = 0; x <= CANVAS_WIDTH; x += 30) {
      const y = Math.sin(x * 0.02 + time * 0.001) * 8;
      ctx.lineTo(x, CANVAS_HEIGHT - 100 + y);
    }
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineTo(0, CANVAS_HEIGHT);
    ctx.fillStyle = 'rgba(30, 64, 175, 0.3)';
    ctx.fill();

    // Secondary Waves (Mist Effect)
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_HEIGHT - 80);
    for (let x = 0; x <= CANVAS_WIDTH; x += 40) {
      const y = Math.cos(x * 0.03 + time * 0.0015) * 12;
      ctx.lineTo(x, CANVAS_HEIGHT - 80 + y);
    }
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineTo(0, CANVAS_HEIGHT);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.2)';
    ctx.fill();
    ctx.restore();

    // 3. Ambient Vignette
    const vignette = ctx.createRadialGradient(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_WIDTH/4, CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_HEIGHT);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 4. Moonlight Glow
    const moonGrad = ctx.createRadialGradient(CANVAS_WIDTH, 50, 10, CANVAS_WIDTH, 50, 150);
    moonGrad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    moonGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  };

  const drawCannon = (ctx: CanvasRenderingContext2D, time: number) => {
    const shooterX = CANVAS_WIDTH / 2;
    const shooterY = CANVAS_HEIGHT - 45; // Moved slightly down

    // Parallax Tilt based on aim
    const aimOffset = (angle.current + Math.PI/2) * 15;

    // 1. Muzzle Flash
    if (muzzleFlash.current > 0) {
      ctx.save();
      ctx.translate(shooterX, shooterY - 30);
      ctx.rotate(angle.current + Math.PI / 2);
      ctx.globalAlpha = muzzleFlash.current;
      const flashSize = 50 * muzzleFlash.current;
      const flashGrad = ctx.createRadialGradient(0, -60, 0, 0, -60, flashSize);
      flashGrad.addColorStop(0, 'rgba(255, 255, 200, 1)');
      flashGrad.addColorStop(0.5, 'rgba(255, 150, 0, 0.5)');
      flashGrad.addColorStop(1, 'rgba(255, 0, 0, 0)');
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.arc(0, -60, flashSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Heavy Base (Wooden Ship Parts)
    ctx.save();
    ctx.translate(shooterX + aimOffset * 0.5, shooterY + 20);
    const baseRadius = 60;
    const baseGrad = ctx.createRadialGradient(0, 0, baseRadius * 0.3, 0, 0, baseRadius);
    baseGrad.addColorStop(0, '#5D4037');
    baseGrad.addColorStop(1, '#2D1D1D');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius, 0, Math.PI, true);
    ctx.fill();
    ctx.restore();

    // 3. Cannon Barrel
    ctx.save();
    ctx.translate(shooterX, shooterY);
    ctx.rotate(angle.current + Math.PI / 2);
    
    const recoilY = Math.pow(recoil.current, 1.2);
    const barrelWidth = 50;
    const barrelHeight = 80;
    
    // Barrel Body
    const barelGrad = ctx.createLinearGradient(-barrelWidth/2, 0, barrelWidth/2, 0);
    barelGrad.addColorStop(0, '#1A1A1A');
    barelGrad.addColorStop(0.5, '#4A4A4A');
    barelGrad.addColorStop(1, '#1A1A1A');
    ctx.fillStyle = barelGrad;
    
    ctx.beginPath();
    ctx.roundRect(-barrelWidth/2, -barrelHeight + recoilY, barrelWidth, barrelHeight, [12, 12, 2, 2]);
    ctx.fill();
    
    // Detail Bands
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(-barrelWidth/2 - 2, -barrelHeight + 20 + recoilY, barrelWidth + 4, 6);
    ctx.fillRect(-barrelWidth/2 - 2, -barrelHeight + 50 + recoilY, barrelWidth + 4, 6);

    ctx.restore();

    // 4. Current Bubble (Inside Cannon Mouth)
    if (gameState === 'PLAYING' && !isShooting.current) {
        ctx.save();
        ctx.translate(shooterX, shooterY);
        ctx.rotate(angle.current + Math.PI / 2);
        
        if (!currentBubblePreview.current || currentBubblePreview.current.color !== currentBubble.current) {
          currentBubblePreview.current = new Bubble(0, 0, currentBubble.current, -1, -1);
        }
        
        currentBubblePreview.current.x = 0;
        currentBubblePreview.current.y = -barrelHeight + 30 + recoilY;
        currentBubblePreview.current.popScale = 0.9;
        currentBubblePreview.current.draw(ctx);
        ctx.restore();
    }

    // 5. Next Bubble Preview (On Deck)
    const previewX = shooterX + 85;
    const previewY = shooterY + 10;
    
    // Preview Platform
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(previewX, previewY + 15, 35, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!nextBubblePreview.current || nextBubblePreview.current.color !== nextBubble.current) {
      nextBubblePreview.current = new Bubble(0, 0, nextBubble.current, -1, -1);
    }
    nextBubblePreview.current.x = previewX;
    nextBubblePreview.current.y = previewY;
    nextBubblePreview.current.popScale = 0.8;
    nextBubblePreview.current.draw(ctx);

    // Swap Hint text if applicable
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SWAP', previewX, previewY + 35);
  };

  const handleSwap = () => {
    if (isShooting.current) return;
    const temp = currentBubble.current;
    currentBubble.current = nextBubble.current;
    nextBubble.current = temp;
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-slate-950 overflow-hidden font-sans">
      {/* HUD */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <div className={`bg-amber-900/80 backdrop-blur-md px-4 py-2 rounded-xl border-2 border-amber-600 shadow-[0_0_20px_rgba(217,119,6,0.3)]`}>
              <span className="text-[8px] uppercase tracking-[0.3em] text-amber-200 font-black block">Voyage</span>
              <div className="text-xl font-black text-white">LVL {levelId}</div>
            </div>
            <div className={`bg-amber-900/80 backdrop-blur-md px-6 py-3 rounded-xl border-2 border-amber-600 shadow-[0_0_20px_rgba(217,119,6,0.3)] transition-all duration-300 ${animateScore ? 'scale-110 border-yellow-400' : ''}`}>
              <span className="text-[10px] uppercase tracking-[0.3em] text-amber-200 font-black block">Treasure</span>
              <div className="text-3xl font-black text-yellow-400 drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]">{score}</div>
            </div>
          </div>
          {combo > 1 && (
            <motion.div 
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              className="bg-red-600 px-4 py-2 rounded-lg text-white font-black text-lg shadow-lg border-2 border-white/20 italic tracking-widest"
            >
              {comboMultiplier.current >= 3 ? 'LEGENDARY COMBO!' : 'PIRATE FURY!'} x{comboMultiplier.current.toFixed(1)}
            </motion.div>
          )}
        </div>
        
        <div className={`bg-amber-900/80 backdrop-blur-md px-6 py-3 rounded-xl border-2 border-amber-600 shadow-[0_0_20px_rgba(217,119,6,0.3)] text-right transition-all duration-300 ${animateMoves ? 'scale-110 border-red-500' : ''}`}>
          <span className="text-[10px] uppercase tracking-[0.3em] text-amber-200 font-black block">Ammunition</span>
          <div className={`text-3xl font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] ${moves < 5 ? 'text-red-500 animate-pulse' : 'text-white'}`}>{moves}</div>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onPointerMove={handleMouseMove}
        onPointerDown={handleClick}
        className="max-w-full h-auto shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-3xl cursor-crosshair border-4 border-white/5 touch-none"
      />

      {/* Almost Win Offer */}
      {showAlmostWin && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center z-[60] text-white p-8 text-center">
          <div className="w-24 h-24 bg-yellow-500/20 rounded-full flex items-center justify-center mb-6 animate-pulse border-2 border-yellow-500/50">
            <Trophy className="text-yellow-500" size={48} />
          </div>
          <h2 className="text-4xl font-black mb-2 tracking-tighter text-yellow-400">ABANDON SHIP?</h2>
          <p className="text-slate-400 mb-8 max-w-[250px] font-bold">Ye be so close to the treasure! Don't let the spirits haunt ye now!</p>
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <button 
              onClick={handleWatchAd}
              className="bg-yellow-600 hover:bg-yellow-500 text-white font-black py-4 rounded-xl transition-all active:scale-95 shadow-[0_0_30px_rgba(202,138,4,0.4)] border-2 border-yellow-400 flex items-center justify-center gap-2 uppercase tracking-widest"
            >
              <Zap size={20} /> REFILL AMMO (+5)
            </button>
            <button 
              onClick={() => {
                setShowAlmostWin(false);
                setGameState('GAMEOVER');
                onGameOver(score);
              }}
              className="text-slate-500 font-bold hover:text-white transition-colors uppercase text-sm tracking-widest"
            >
              Walk the plank (End Game)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameCanvas;
