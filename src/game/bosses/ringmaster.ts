import {
  BossContext,
  BossController,
  BossHitbox,
  Difficulty,
  DIFFICULTY_INFO,
  GROUND_Y,
} from '../types';
import {
  CREAM,
  INK,
  PARRY_PINK,
  boil,
  drawComicStar,
  drawGlove,
  drawGroundShadow,
  drawPieEye,
  drawRubberLimb,
} from '../drawUtils';

// ISLE 2 BOSS: BARON BOPPO — THE BIG-TOP RINGMASTER
// Phase 1: flaming juggling pins, bouncing cannonballs, pink parade balloons
// Phase 2: acrobatic unicycle dash across stage + rapid pie-throw fan
// Phase 3: giant honking nose cannon & circus confetti storm!

export class BaronBoppo implements BossController {
  readonly id = 'ringmaster' as const;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number;
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;

  private x = 970;
  private y = GROUND_Y;
  private time = 0;
  private attackTimer = 1.4;
  private attackIndex = 0;
  private juggleSpeed = 3.5;

  constructor(difficulty: Difficulty) {
    this.maxHp = Math.round(5000 * DIFFICULTY_INFO[difficulty].hpMult);
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, 1 - this.hp / this.maxHp));
  }

  getHitboxes(): BossHitbox[] {
    if (this.knockedOut) return [];
    return [{ x: this.x, y: this.y - 122, rx: 86, ry: 118, contactDamage: true }];
  }

  onHit(damage: number, bx: number, by: number, ctx: BossContext): boolean {
    if (this.knockedOut) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.hitFlash = 0.09;
    this.score += Math.round(damage * 10);
    ctx.spawnParticle({
      x: bx,
      y: by,
      vx: (Math.random() - 0.5) * 180,
      vy: -120 - Math.random() * 140,
      size: 7,
      grow: -8,
      life: 0.25,
      maxLife: 0.25,
      color: '#ffe066',
      kind: 'confetti',
      rotation: 0,
      spin: 9,
      gravity: 220,
    });

    const r = this.hp / this.maxHp;
    if (this.phase === 1 && r <= 0.66) {
      this.phase = 2;
      ctx.onPhaseChange(2);
      ctx.playSfx('shatter_crash');
      ctx.shake(15);
      for (let i = 0; i < 20; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 100,
          y: this.y - 110,
          vx: (Math.random() - 0.5) * 420,
          vy: -190 - Math.random() * 260,
          size: 12,
          grow: -4,
          life: 0.9,
          maxLife: 0.9,
          color: i % 2 === 0 ? '#f5c63b' : '#b82c38',
          kind: 'confetti',
          rotation: Math.random() * 6,
          spin: 12,
          gravity: 280,
        });
      }
    } else if (this.phase === 2 && r <= 0.33) {
      this.phase = 3;
      ctx.onPhaseChange(3);
      ctx.playSfx('fire_burn');
      ctx.shake(17);
      for (let i = 0; i < 22; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 120,
          y: this.y - 140,
          vx: (Math.random() - 0.5) * 340,
          vy: -180 - Math.random() * 260,
          size: 14,
          grow: -4,
          life: 0.85,
          maxLife: 0.85,
          color: i % 2 === 0 ? '#ff6a1a' : '#ffe066',
          kind: 'puff',
          rotation: 0,
          spin: 4,
          gravity: -100,
        });
      }
    }
    return true;
  }

  onParry(ctx: BossContext): void {
    this.score += 180;
    ctx.spawnParticle({
      x: this.x - 80,
      y: this.y - 150,
      vx: -40,
      vy: -80,
      size: 16,
      grow: 18,
      life: 0.45,
      maxLife: 0.45,
      color: PARRY_PINK,
      kind: 'star',
      rotation: 0,
      spin: 6,
      gravity: 0,
    });
  }

  startKnockout(ctx: BossContext): void {
    this.knockedOut = true;
    this.knockoutTimer = 0;
    ctx.playSfx('kettle_clang');
    ctx.shake(16);
    for (let i = 0; i < 30; i++) {
      ctx.spawnParticle({
        x: this.x + (Math.random() - 0.5) * 150,
        y: this.y - 120,
        vx: (Math.random() - 0.5) * 440,
        vy: -160 - Math.random() * 320,
        size: 11 + Math.random() * 10,
        grow: -4,
        life: 1.2,
        maxLife: 1.2,
        color: i % 3 === 0 ? '#d93d32' : i % 3 === 1 ? '#f5c63b' : CREAM,
        kind: 'confetti',
        rotation: Math.random() * 6,
        spin: 9,
        gravity: 260,
      });
    }
  }

  update(dt: number, ctx: BossContext): void {
    this.time += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.knockedOut) {
      this.knockoutTimer += dt;
      return;
    }

    const amp = this.phase === 1 ? 45 : this.phase === 2 ? 120 : 80;
    const spd = this.phase === 1 ? 1.2 : this.phase === 2 ? 2.1 : 2.6;
    this.x = 940 + Math.sin(this.time * spd) * amp;
    this.juggleSpeed = 3.5 + this.phase * 1.6;

    this.attackTimer -= dt * ctx.speedMult;
    if (this.attackTimer <= 0) {
      const idx = this.attackIndex++;
      if (this.phase === 1) {
        if (idx % 3 === 0) this.attackFlamingPins(ctx, 3);
        else if (idx % 3 === 1) this.attackBalloons(ctx, 2);
        else this.attackCannonballs(ctx);
        this.attackTimer = 1.9;
      } else if (this.phase === 2) {
        if (idx % 3 === 0) this.attackFlamingPins(ctx, 4);
        else if (idx % 3 === 1) this.attackBalloons(ctx, 3);
        else this.attackCannonballs(ctx);
        this.attackTimer = 1.65;
      } else {
        if (idx % 2 === 0) {
          this.attackFlamingPins(ctx, 5);
          this.attackBalloons(ctx, 2);
        } else {
          this.attackStarBurst(ctx);
        }
        this.attackTimer = 1.45;
      }
    }
  }

  private attackFlamingPins(ctx: BossContext, count: number): void {
    ctx.playSfx('velvet_fan');
    for (let i = 0; i < count; i++) {
      const isPink = i === Math.floor(count / 2);
      ctx.spawnProjectile({
        x: this.x - 50,
        y: this.y - 165,
        vx: -(240 + i * 80) * ctx.speedMult,
        vy: -360 - (i % 2) * 90,
        radius: 19,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6,
        maxLife: 6,
        kind: 'pin',
        gravity: 760,
        bounce: true,
        bounceCount: 2,
        color: isPink ? PARRY_PINK : '#e85b2c',
        angle: 0,
        spin: -9,
        wobblePhase: i,
      });
    }
  }

  private attackBalloons(ctx: BossContext, count: number): void {
    ctx.playSfx('barnacle_bubble');
    for (let i = 0; i < count; i++) {
      const isPink = i % 2 === 0;
      ctx.spawnProjectile({
        x: this.x - 80 - i * 120,
        y: GROUND_Y - 175 - (i % 2) * 90,
        vx: -(220 + i * 35) * ctx.speedMult,
        vy: 0,
        radius: 24,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6,
        maxLife: 6,
        kind: 'jellyfish',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#f5c63b',
        angle: 0,
        spin: 0,
        wobblePhase: i * 1.6,
      });
    }
  }

  private attackCannonballs(ctx: BossContext): void {
    ctx.playSfx('barnacle_cannon');
    ctx.shake(7);
    ctx.spawnProjectile({
      x: this.x - 95,
      y: GROUND_Y - 32,
      vx: -380 * ctx.speedMult,
      vy: -220,
      radius: 26,
      damage: 1,
      parryable: false,
      parried: false,
      life: 5,
      maxLife: 5,
      kind: 'barrel',
      gravity: 780,
      bounce: true,
      bounceCount: 4,
      color: '#2e2421',
      angle: 0,
      spin: -8,
      wobblePhase: 0,
    });
  }

  private attackStarBurst(ctx: BossContext): void {
    ctx.playSfx('kettle_clang');
    const aim = Math.atan2(ctx.heroY - 48 - (this.y - 140), ctx.heroX - this.x);
    for (let i = -2; i <= 2; i++) {
      const a = aim + i * 0.23;
      const isPink = i === 0;
      ctx.spawnProjectile({
        x: this.x - 60,
        y: this.y - 140,
        vx: Math.cos(a) * 350 * ctx.speedMult,
        vy: Math.sin(a) * 350 * ctx.speedMult,
        radius: 17,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'cinder',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#f2b830',
        angle: a,
        spin: 7,
        wobblePhase: i,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, frame: number, time: number): void {
    drawGroundShadow(ctx, this.x, this.y, 0, 92);
    ctx.save();
    ctx.translate(this.x, this.y);
    const wobble = boil(41, frame, 1.4);
    const isHit = this.hitFlash > 0;

    // ── PHASE 2: GIANT STRIPED CIRCUS CANNON TANK! ──────────────
    if (this.phase === 2 && !this.knockedOut) {
      ctx.fillStyle = isHit ? '#fff5d6' : '#2b2220';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      // Big angled cannon barrel
      ctx.save();
      ctx.translate(0, -108);
      ctx.rotate(-0.2 + Math.sin(time * 5) * 0.08);
      ctx.fillRect(-130, -44, 180, 88);
      ctx.strokeRect(-130, -44, 180, 88);
      ctx.fillStyle = '#f0c456';
      ctx.fillRect(-136, -50, 24, 100);
      ctx.strokeRect(-136, -50, 24, 100);
      ctx.restore();
      // Striped red-cream carriage & wheels
      ctx.fillStyle = '#b82c38';
      ctx.beginPath();
      ctx.roundRect(-78, -96, 156, 62, 16);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -20 + wobble, -66, 15, 18, -0.3, 0, -1, 0.8);
      drawPieEye(ctx, 26 + wobble, -66, 15, 18, -0.3, 0, -1, 0.8);
      [-52, 52].forEach((wx) => {
        ctx.fillStyle = '#f0c456';
        ctx.beginPath();
        ctx.arc(wx, -34, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
      return;
    }

    // ── PHASE 3: MANIC FLAMING HOT-AIR BALLOON! ──────────────────
    if (this.phase === 3) {
      const floatY = -175 + Math.sin(time * 4) * 32;
      ctx.translate(0, floatY);
      // Flame rays around balloon
      drawComicStar(ctx, 0, -40, 128, 96, 12, time * 2.5, isHit ? '#fffdf5' : '#ff6b1f', INK, 4);
      ctx.fillStyle = isHit ? '#fffdf5' : '#b82c38';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.ellipse(wobble, -40, 92, 98, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5c63b';
      ctx.fillRect(-16, -134, 32, 188);
      ctx.strokeRect(-16, -134, 32, 188);
      // Giant grinning sun-clown face!
      const dizzy = this.knockedOut ? time : -1;
      drawPieEye(ctx, -34, -52, 19, 24, -0.3, 0, -1, 0.95, false, dizzy);
      drawPieEye(ctx, 34, -52, 19, 24, -0.3, 0, -1, 0.95, false, dizzy);
      ctx.fillStyle = '#e0352b';
      ctx.beginPath();
      ctx.arc(0, -32, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2e1410';
      ctx.beginPath();
      ctx.arc(0, -4, 32, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tiny basket underneath
      ctx.fillStyle = '#8f5a2b';
      ctx.fillRect(-34, 82, 68, 36);
      ctx.strokeRect(-34, 82, 68, 36);
      ctx.restore();
      return;
    }

    // Unicycle wheel rolling underneath!
    ctx.save();
    ctx.translate(0, -34);
    ctx.rotate(-time * 6);
    ctx.fillStyle = '#2d211c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0c456';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(28, 0);
    ctx.moveTo(0, -28);
    ctx.lineTo(0, 28);
    ctx.stroke();
    ctx.restore();

    // Stripped red & cream Ringmaster Tailcoat
    ctx.fillStyle = isHit ? '#fff5d6' : '#b82c38';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.roundRect(-62 + wobble, -162, 124, 108, 34);
    ctx.fill();
    ctx.stroke();

    // Gold sash & bow-tie
    ctx.fillStyle = '#f0c456';
    ctx.fillRect(-16, -158, 32, 98);
    ctx.strokeRect(-16, -158, 32, 98);

    // Expressive Head
    ctx.fillStyle = isHit ? '#fffdf5' : CREAM;
    ctx.beginPath();
    ctx.ellipse(wobble, -186, 54, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Giant rosy honking clown nose!
    ctx.fillStyle = '#e0352b';
    ctx.beginPath();
    ctx.arc(-8 + wobble, -182, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawPieEye(ctx, -26 + wobble, -200, 13, 16, -0.3, 0, -1, this.phase >= 2 ? 0.8 : 0.3, false, this.knockedOut ? time : -1);
    drawPieEye(ctx, 14 + wobble, -200, 13, 16, -0.3, 0, -1, this.phase >= 2 ? 0.8 : 0.3, false, this.knockedOut ? time : -1);

    // Big grinning showman smile
    ctx.fillStyle = '#2e1410';
    ctx.beginPath();
    ctx.arc(-6 + wobble, -166, 22, 0.1, Math.PI - 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tall striped Top Hat!
    ctx.fillStyle = '#241c1a';
    ctx.beginPath();
    ctx.ellipse(0, -228, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b82c38';
    ctx.fillRect(-40, -294, 80, 66);
    ctx.strokeRect(-40, -294, 80, 66);
    ctx.fillStyle = '#f0c456';
    ctx.fillRect(-40, -248, 80, 16);
    ctx.strokeRect(-40, -248, 80, 16);

    // Orbiting juggling balls & arms
    [-1, 1].forEach((side) => {
      const a = time * this.juggleSpeed + (side === 1 ? Math.PI : 0);
      const hx = side * 90 + Math.cos(a) * 18;
      const hy = -132 + Math.sin(a) * 26;
      drawRubberLimb(ctx, side * 52, -135, side * 78, -108, hx, hy, 10, INK);
      drawGlove(ctx, hx, hy, 1.15, side > 0 ? 0 : Math.PI, false);
    });

    if (this.knockedOut) {
      for (let i = 0; i < 4; i++) {
        const a = time * 5 + (i * Math.PI * 2) / 4;
        drawComicStar(ctx, Math.cos(a) * 72, -310 + Math.sin(a) * 16, 14, 6, 5, time * 4, '#ffe066', INK, 2);
      }
    }

    ctx.restore();
  }
}
