import {
  BossContext,
  BossController,
  BossHitbox,
  Difficulty,
  GROUND_Y,
  StageId,
  WORLD_W,
} from '../types';
import { CREAM, INK, PARRY_PINK, drawComicStar, drawPieEye } from '../drawUtils';

// TRUE SIDE-SCROLLING RUN & GUN LEVEL (Forest Folio & Railway Rampage)!
// Defeat ink enemies, collect 5 glowing Gold Coins, hop platforms, and reach the Finish Banner!

interface RunEnemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  kind: 'slime' | 'bee' | 'acorn';
  hitFlash: number;
  bob: number;
}

interface RunCoin {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

export class RunAndGunStage implements BossController {
  readonly id: StageId;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number; // distance remaining to finish!
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;
  coinsCollected = 0;

  private scrollDist = 0;
  private totalLength: number;
  private enemies: RunEnemy[] = [];
  private coins: RunCoin[] = [];
  private nextId = 1;
  private spawnTimer = 0.7;
  private coinTimer = 2.4;
  private nextCoinCount = 0;
  private isRail: boolean;
  private time = 0;

  constructor(stageId: 'rungun_1' | 'rungun_2', difficulty: Difficulty) {
    this.id = stageId;
    this.isRail = stageId === 'rungun_2';
    this.totalLength = difficulty === 'expert' ? 420 : difficulty === 'simple' ? 280 : 340;
    this.maxHp = this.totalLength;
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, this.scrollDist / this.totalLength));
  }

  getHitboxes(): BossHitbox[] {
    if (this.knockedOut) return [];
    return this.enemies.map((e) => ({
      x: e.x,
      y: e.y,
      rx: e.r,
      ry: e.r,
      contactDamage: true,
    }));
  }

  onHit(damage: number, bx: number, by: number, ctx: BossContext): boolean {
    if (this.knockedOut) return false;
    let best: RunEnemy | null = null;
    let bestD = 70;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - bx, e.y - by);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (!best) return false;
    best.hp -= damage;
    best.hitFlash = 0.08;
    if (best.hp <= 0) {
      this.score += 140;
      this.combo++;
      ctx.playSfx('duck_hit');
      for (let i = 0; i < 8; i++) {
        ctx.spawnParticle({
          x: best.x,
          y: best.y,
          vx: (Math.random() - 0.5) * 260,
          vy: -120 - Math.random() * 180,
          size: 8,
          grow: -8,
          life: 0.4,
          maxLife: 0.4,
          color: i % 2 === 0 ? '#ffe066' : CREAM,
          kind: 'puff',
          rotation: 0,
          spin: 0,
          gravity: 220,
        });
      }
      this.enemies = this.enemies.filter((x) => x.id !== best!.id);
    }
    return true;
  }

  onParry(ctx: BossContext): void {
    this.score += 200;
    this.scrollDist = Math.min(this.totalLength, this.scrollDist + 14);
    ctx.spawnText({
      x: ctx.heroX,
      y: ctx.heroY - 90,
      vy: -70,
      text: 'PARRY BOOST!',
      color: PARRY_PINK,
      life: 0.8,
      maxLife: 0.8,
      scale: 1.15,
    });
  }

  startKnockout(ctx: BossContext): void {
    this.knockedOut = true;
    this.knockoutTimer = 0;
    this.enemies = [];
    ctx.playSfx('victory');
    ctx.shake(10);
    for (let i = 0; i < 36; i++) {
      ctx.spawnParticle({
        x: 640 + (Math.random() - 0.5) * 700,
        y: 260 + (Math.random() - 0.5) * 180,
        vx: (Math.random() - 0.5) * 340,
        vy: -140 - Math.random() * 260,
        size: 11,
        grow: -4,
        life: 1.3,
        maxLife: 1.3,
        color: i % 3 === 0 ? '#ffd859' : i % 3 === 1 ? '#38b578' : '#e04231',
        kind: 'confetti',
        rotation: Math.random() * 6,
        spin: 8,
        gravity: 220,
      });
    }
  }

  update(dt: number, ctx: BossContext): void {
    this.time += dt;
    if (this.knockedOut) {
      this.knockoutTimer += dt;
      return;
    }

    // Advance scrolling distance steadily (faster when hero stays right side!)
    const paceBoost = ctx.heroX > 640 ? 1.32 : ctx.heroX > 420 ? 1.05 : 0.82;
    this.scrollDist = Math.min(this.totalLength, this.scrollDist + dt * 11 * paceBoost * ctx.speedMult);
    this.hp = Math.max(0, this.totalLength - this.scrollDist);

    const progress = this.getPhaseProgress();
    this.phase = progress > 0.66 ? 3 : progress > 0.33 ? 2 : 1;

    // Spawn 5 collectible Gold Coins along the adventure!
    if (this.nextCoinCount < 5) {
      this.coinTimer -= dt;
      if (this.coinTimer <= 0) {
        this.coinTimer = 4.2;
        this.nextCoinCount++;
        this.coins.push({
          id: this.nextId++,
          x: WORLD_W + 40,
          y: GROUND_Y - 110 - (this.nextCoinCount % 2) * 120,
          collected: false,
        });
      }
    }

    // Spawn enemies & occasional pink parry bugs!
    this.spawnTimer -= dt * ctx.speedMult;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.isRail ? 1.05 : 1.25;
      const r = Math.random();
      if (r < 0.25) {
        // Pink parryable balloon/orb
        ctx.spawnProjectile({
          x: WORLD_W + 40,
          y: GROUND_Y - 150 - Math.random() * 130,
          vx: -230 * ctx.speedMult,
          vy: 0,
          radius: 22,
          damage: 0,
          parryable: true,
          parried: false,
          life: 8,
          maxLife: 8,
          kind: 'jellyfish',
          gravity: 0,
          bounce: false,
          bounceCount: 0,
          color: PARRY_PINK,
          angle: 0,
          spin: 0,
          wobblePhase: Math.random() * 6,
        });
      } else if (r < 0.62) {
        this.enemies.push({
          id: this.nextId++,
          x: WORLD_W + 50,
          y: GROUND_Y - 26,
          vx: -(170 + this.phase * 28) * ctx.speedMult,
          vy: 0,
          r: 26,
          hp: 15,
          kind: 'slime',
          hitFlash: 0,
          bob: Math.random() * 6,
        });
      } else {
        this.enemies.push({
          id: this.nextId++,
          x: WORLD_W + 50,
          y: GROUND_Y - 165 - Math.random() * 120,
          vx: -(205 + this.phase * 30) * ctx.speedMult,
          vy: 0,
          r: 24,
          hp: 12,
          kind: this.isRail ? 'acorn' : 'bee',
          hitFlash: 0,
          bob: Math.random() * 6,
        });
      }
    }

    // Update enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.x += e.vx * dt;
      e.bob += dt * 5;
      if (e.kind === 'bee' || e.kind === 'acorn') {
        e.y += Math.sin(e.bob) * 60 * dt;
      }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.x < -80) this.enemies.splice(i, 1);
    }

    // Update coins & pickup check
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.x -= 185 * dt;
      if (!c.collected && Math.hypot(c.x - ctx.heroX, c.y - (ctx.heroY - 48)) < 54) {
        c.collected = true;
        this.coinsCollected++;
        this.score += 300;
        ctx.playSfx('coin');
        ctx.spawnText({
          x: c.x,
          y: c.y - 24,
          vy: -70,
          text: '+1 COIN!',
          color: '#ffe066',
          life: 0.75,
          maxLife: 0.75,
          scale: 1.2,
        });
      }
      if (c.collected || c.x < -60) this.coins.splice(i, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D, _frame: number, time: number): void {
    // Draw moving coins
    for (const c of this.coins) {
      const sx = Math.abs(Math.cos(time * 5 + c.id)) * 0.6 + 0.4;
      ctx.save();
      ctx.translate(c.x, c.y + Math.sin(time * 6 + c.id) * 8);
      ctx.scale(sx, 1);
      ctx.fillStyle = '#ffcf3b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5b5';
      ctx.font = 'bold 20px "Yeseva One", serif';
      ctx.textAlign = 'center';
      ctx.fillText('¢', 0, 7);
      ctx.restore();
    }

    // Draw enemies
    for (const e of this.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      const flash = e.hitFlash > 0;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      if (e.kind === 'slime') {
        ctx.fillStyle = flash ? '#fff6d6' : this.isRail ? '#4d6580' : '#4a8c57';
        ctx.beginPath();
        ctx.arc(0, 4, e.r, Math.PI, 0, false);
        ctx.lineTo(e.r, 24);
        ctx.lineTo(-e.r, 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawPieEye(ctx, -8, 2, 6, 7, -0.4, 0, -1, 0.5);
        drawPieEye(ctx, 8, 2, 6, 7, -0.4, 0, -1, 0.5);
      } else if (e.kind === 'bee') {
        // Wing buzz
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(4, -22 + Math.sin(time * 36) * 5, 14, 9, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = flash ? '#fff6d6' : '#f2bd33';
        ctx.beginPath();
        ctx.ellipse(0, 0, e.r, e.r * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.fillRect(-4, -15, 8, 30);
        drawPieEye(ctx, -12, -3, 5, 6, -0.4, 0, -1, 0.7);
      } else {
        drawComicStar(ctx, 0, 0, e.r * 1.15, e.r * 0.75, 8, time * 7, flash ? '#fff6d6' : '#c98834', INK, 3);
        drawPieEye(ctx, -6, 0, 5, 6, -0.4, 0, -1, 0.8);
      }
      ctx.restore();
    }

    // Finish GOAL signpost appearing near the end!
    const rem = this.totalLength - this.scrollDist;
    if (rem < 55) {
      const gx = WORLD_W * 0.5 + rem * 12;
      ctx.save();
      ctx.translate(gx, GROUND_Y);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -150);
      ctx.stroke();
      ctx.fillStyle = '#c93e2e';
      ctx.fillRect(0, -150, 96, 52);
      ctx.strokeRect(0, -150, 96, 52);
      ctx.fillStyle = CREAM;
      ctx.font = 'bold 26px "Yeseva One", serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOAL!', 48, -115);
      ctx.restore();
    }
  }
}
