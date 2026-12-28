import {
  BossContext,
  BossController,
  BossHitbox,
  Difficulty,
  GROUND_Y,
} from '../types';
import { CREAM, INK, PARRY_PINK, drawComicStar, drawParryHalo } from '../drawUtils';

// BONUS STAGE: Boardwalk Carnival Shooting Gallery!
// Knock down moving wooden ducks, golden stars, and parry floating pink balloons!

interface GalleryTarget {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'duck' | 'golden' | 'bullseye';
  hp: number;
  hitFlash: number;
  bob: number;
}

export class CarnivalGallery implements BossController {
  readonly id = 'carnival' as const;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number;
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;

  private targets: GalleryTarget[] = [];
  private nextTargetId = 1;
  private spawnTimer = 0.4;
  private balloonTimer = 2.4;
  private time = 0;
  private comboDecay = 0;

  constructor(difficulty: Difficulty) {
    this.maxHp = difficulty === 'expert' ? 320 : difficulty === 'simple' ? 180 : 240;
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, 1 - this.hp / this.maxHp));
  }

  getHitboxes(): BossHitbox[] {
    if (this.knockedOut) return [];
    return this.targets.map((t) => ({
      x: t.x,
      y: t.y,
      rx: t.r,
      ry: t.r,
      contactDamage: false,
    }));
  }

  onHit(damage: number, bx: number, by: number, ctx: BossContext): boolean {
    if (this.knockedOut) return false;
    // Find closest target
    let best: GalleryTarget | null = null;
    let bestDist = 72;
    for (const t of this.targets) {
      const d = Math.hypot(t.x - bx, t.y - by);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    if (!best) return false;

    best.hp -= damage;
    best.hitFlash = 0.08;
    if (best.hp <= 0) {
      this.combo++;
      this.comboDecay = 3.2;
      const pts = (best.kind === 'golden' ? 300 : best.kind === 'bullseye' ? 200 : 120) * Math.min(5, this.combo);
      this.score += pts;
      const progressDmg = best.kind === 'golden' ? 28 : best.kind === 'bullseye' ? 20 : 14;
      this.hp = Math.max(0, this.hp - progressDmg);
      ctx.playSfx('duck_hit');
      ctx.spawnText({
        x: best.x,
        y: best.y - 24,
        vy: -70,
        text: `+${pts}`,
        color: best.kind === 'golden' ? '#ffdf5e' : CREAM,
        life: 0.75,
        maxLife: 0.75,
        scale: best.kind === 'golden' ? 1.25 : 1,
      });
      for (let i = 0; i < 8; i++) {
        ctx.spawnParticle({
          x: best.x,
          y: best.y,
          vx: (Math.random() - 0.5) * 280,
          vy: -120 - Math.random() * 180,
          size: 8 + Math.random() * 6,
          grow: -8,
          life: 0.45,
          maxLife: 0.45,
          color: best.kind === 'golden' ? '#ffd95e' : i % 2 === 0 ? '#e8b33b' : '#cf4c38',
          kind: 'confetti',
          rotation: Math.random() * 6,
          spin: 8,
          gravity: 340,
        });
      }
      this.targets = this.targets.filter((x) => x.id !== best!.id);
    }
    return true;
  }

  onParry(ctx: BossContext): void {
    this.combo += 2;
    this.comboDecay = 3.8;
    this.score += 350;
    this.hp = Math.max(0, this.hp - 24);
    ctx.spawnText({
      x: ctx.heroX,
      y: ctx.heroY - 90,
      vy: -85,
      text: 'PARRY! +350',
      color: PARRY_PINK,
      life: 0.85,
      maxLife: 0.85,
      scale: 1.2,
    });
  }

  startKnockout(ctx: BossContext): void {
    this.knockedOut = true;
    this.knockoutTimer = 0;
    this.targets = [];
    ctx.playSfx('victory');
    ctx.shake(10);
    for (let i = 0; i < 32; i++) {
      ctx.spawnParticle({
        x: 640 + (Math.random() - 0.5) * 600,
        y: 260 + (Math.random() - 0.5) * 140,
        vx: (Math.random() - 0.5) * 320,
        vy: -160 - Math.random() * 240,
        size: 11 + Math.random() * 10,
        grow: -4,
        life: 1.2 + Math.random() * 0.4,
        maxLife: 1.6,
        color: i % 3 === 0 ? '#ffd95e' : i % 3 === 1 ? '#d44533' : '#409e94',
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

    if (this.comboDecay > 0) {
      this.comboDecay -= dt;
      if (this.comboDecay <= 0) this.combo = 0;
    }

    const progress = this.getPhaseProgress();
    this.phase = progress > 0.66 ? 3 : progress > 0.33 ? 2 : 1;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 0.82 + Math.random() * 0.38;
      const lane = Math.floor(Math.random() * 3);
      const laneY = lane === 0 ? 235 : lane === 1 ? 355 : 465;
      const fromRight = lane % 2 === 0;
      const r = Math.random();
      const kind = r < 0.2 ? 'golden' : r < 0.52 ? 'bullseye' : 'duck';
      this.targets.push({
        id: this.nextTargetId++,
        x: fromRight ? 1320 : -40,
        y: laneY,
        vx: (fromRight ? -1 : 1) * (170 + lane * 26 + this.phase * 22) * ctx.speedMult,
        vy: 0,
        r: kind === 'golden' ? 28 : 34,
        kind,
        hp: kind === 'bullseye' ? 8 : 5,
        hitFlash: 0,
        bob: Math.random() * 6,
      });
    }

    // Gentle floating pink balloons to practice mid-air parrying!
    this.balloonTimer -= dt;
    if (this.balloonTimer <= 0) {
      this.balloonTimer = 3.2;
      ctx.spawnProjectile({
        x: 1180,
        y: GROUND_Y - 190 - Math.random() * 140,
        vx: -130,
        vy: 0,
        radius: 26,
        damage: 0, // safe practice balloon!
        parryable: true,
        parried: false,
        life: 9,
        maxLife: 9,
        kind: 'jellyfish',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: PARRY_PINK,
        angle: 0,
        spin: 0,
        wobblePhase: Math.random() * 6,
      });
    }

    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      t.x += t.vx * dt;
      t.bob += dt * 4.5;
      if (t.hitFlash > 0) t.hitFlash -= dt;
      if (t.x < -100 || t.x > 1380) this.targets.splice(i, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D, _frame: number, time: number): void {
    // Draw wooden gallery shelf rails
    ctx.save();
    [268, 388, 498].forEach((ry) => {
      ctx.fillStyle = '#5c3b24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(0, ry, 1280, 12);
      ctx.strokeRect(0, ry, 1280, 12);
    });
    ctx.restore();

    for (const t of this.targets) {
      const yy = t.y + Math.sin(t.bob) * 8;
      ctx.save();
      ctx.translate(t.x, yy);
      if (t.vx < 0) ctx.scale(-1, 1);

      // Little wooden mounting post
      ctx.fillStyle = '#70472b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(-5, 16, 10, 26);
      ctx.strokeRect(-5, 16, 10, 26);

      if (t.kind === 'bullseye') {
        // Classic spinning red/cream carnival target!
        const rings = [
          { r: 34, c: '#c9382e' },
          { r: 23, c: CREAM },
          { r: 12, c: '#c9382e' },
        ];
        rings.forEach((rg) => {
          ctx.fillStyle = t.hitFlash > 0 ? '#fff9d6' : rg.c;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      } else {
        // Charming painted wooden duck target!
        const duckColor = t.hitFlash > 0 ? '#fff9d6' : t.kind === 'golden' ? '#f5ca45' : '#e6a83a';
        if (t.kind === 'golden') {
          drawParryHalo(ctx, 0, 0, 32, time);
        }
        ctx.fillStyle = duckColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 6, 28, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(16, -12, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Orange bill
        ctx.fillStyle = '#e06724';
        ctx.beginPath();
        ctx.moveTo(28, -14);
        ctx.lineTo(42, -9);
        ctx.lineTo(28, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Eye
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(20, -14, 3.2, 0, Math.PI * 2);
        ctx.fill();
        if (t.kind === 'golden') {
          drawComicStar(ctx, -6, 6, 12, 5, 5, time * 2, '#fff5b0', INK, 1.5);
        }
      }
      ctx.restore();
    }
  }
}
