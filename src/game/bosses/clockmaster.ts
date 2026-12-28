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
  drawGroundShadow,
  drawPieEye,
} from '../drawUtils';

// ISLE 3 BOSS: MASTER TICKTOCK — CLOCKTOWER SOVEREIGN
// Phase 1: spinning brass gears, sweeping clock-hand waves, pink hourglass orbs
// Phase 2: booming midnight gong soundwaves + telegraph chime lightning strikes
// Phase 3: overdrive ticking spiral gears & bouncing brass bells!

export class MasterTicktock implements BossController {
  readonly id = 'clockmaster' as const;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number;
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;

  private x = 965;
  private y = 340;
  private time = 0;
  private attackTimer = 1.45;
  private attackIndex = 0;
  private gongFlash = 0;

  constructor(difficulty: Difficulty) {
    this.maxHp = Math.round(6000 * DIFFICULTY_INFO[difficulty].hpMult);
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, 1 - this.hp / this.maxHp));
  }

  getHitboxes(): BossHitbox[] {
    if (this.knockedOut) return [];
    return [{ x: this.x, y: this.y, rx: 102, ry: 108, contactDamage: true }];
  }

  onHit(damage: number, bx: number, by: number, ctx: BossContext): boolean {
    if (this.knockedOut) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.hitFlash = 0.09;
    this.score += Math.round(damage * 10);
    ctx.spawnParticle({
      x: bx,
      y: by,
      vx: (Math.random() - 0.5) * 190,
      vy: -90 - Math.random() * 140,
      size: 7,
      grow: -8,
      life: 0.25,
      maxLife: 0.25,
      color: '#ffe078',
      kind: 'spark',
      rotation: 0,
      spin: 9,
      gravity: 190,
    });

    const r = this.hp / this.maxHp;
    if (this.phase === 1 && r <= 0.66) {
      this.phase = 2;
      ctx.onPhaseChange(2);
      ctx.playSfx('shatter_crash');
      ctx.shake(16);
      for (let i = 0; i < 22; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 120,
          y: this.y + (Math.random() - 0.5) * 120,
          vx: (Math.random() - 0.5) * 440,
          vy: -190 - Math.random() * 280,
          size: 13,
          grow: -5,
          life: 0.95,
          maxLife: 0.95,
          color: i % 2 === 0 ? '#d9f4ff' : '#f0c456',
          kind: 'spark',
          rotation: Math.random() * 6,
          spin: 12,
          gravity: 340,
        });
      }
    } else if (this.phase === 2 && r <= 0.33) {
      this.phase = 3;
      ctx.onPhaseChange(3);
      ctx.playSfx('fire_burn');
      ctx.shake(18);
      for (let i = 0; i < 24; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 140,
          y: this.y + (Math.random() - 0.5) * 140,
          vx: (Math.random() - 0.5) * 380,
          vy: -180 - Math.random() * 260,
          size: 15,
          grow: -4,
          life: 0.9,
          maxLife: 0.9,
          color: i % 2 === 0 ? '#ff9d1c' : '#ffe066',
          kind: 'star',
          rotation: Math.random() * 6,
          spin: 10,
          gravity: -60,
        });
      }
    }
    return true;
  }

  onParry(ctx: BossContext): void {
    this.score += 200;
    ctx.spawnParticle({
      x: this.x - 90,
      y: this.y,
      vx: -40,
      vy: -80,
      size: 18,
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
    ctx.playSfx('clock_gong');
    ctx.shake(18);
    for (let i = 0; i < 32; i++) {
      ctx.spawnParticle({
        x: this.x + (Math.random() - 0.5) * 160,
        y: this.y + (Math.random() - 0.5) * 140,
        vx: (Math.random() - 0.5) * 460,
        vy: -160 - Math.random() * 340,
        size: 11 + Math.random() * 10,
        grow: -4,
        life: 1.3,
        maxLife: 1.3,
        color: i % 3 === 0 ? '#f0c456' : i % 3 === 1 ? '#b8682a' : CREAM,
        kind: i % 2 === 0 ? 'star' : 'confetti',
        rotation: Math.random() * 6,
        spin: 10,
        gravity: 260,
      });
    }
  }

  update(dt: number, ctx: BossContext): void {
    this.time += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.gongFlash > 0) this.gongFlash = Math.max(0, this.gongFlash - dt * 2.2);
    if (this.knockedOut) {
      this.knockoutTimer += dt;
      return;
    }

    this.x = 965 + Math.sin(this.time * (1 + this.phase * 0.4)) * 55;
    this.y = 330 + Math.cos(this.time * (1.6 + this.phase * 0.5)) * 68;

    this.attackTimer -= dt * ctx.speedMult;
    if (this.attackTimer <= 0) {
      const idx = this.attackIndex++;
      if (this.phase === 1) {
        if (idx % 3 === 0) this.attackGears(ctx, 3);
        else if (idx % 3 === 1) this.attackGongRings(ctx);
        else this.attackBells(ctx);
        this.attackTimer = 1.9;
      } else if (this.phase === 2) {
        if (idx % 3 === 0) this.attackLightning(ctx);
        else if (idx % 3 === 1) this.attackGears(ctx, 4);
        else this.attackGongRings(ctx);
        this.attackTimer = 1.65;
      } else {
        if (idx % 2 === 0) {
          this.attackSpiralGears(ctx);
        } else {
          this.attackLightning(ctx);
          this.attackBells(ctx);
        }
        this.attackTimer = 1.45;
      }
    }
  }

  private attackGears(ctx: BossContext, count: number): void {
    ctx.playSfx('clock_tick');
    for (let i = 0; i < count; i++) {
      const isPink = i === 1;
      ctx.spawnProjectile({
        x: this.x - 85 - i * 80,
        y: 190 + (i % 3) * 140,
        vx: -(290 + i * 38) * ctx.speedMult,
        vy: 0,
        radius: 23,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6,
        maxLife: 6,
        kind: 'gear',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#d9a43d',
        angle: 0,
        spin: 8,
        wobblePhase: i,
      });
    }
  }

  private attackGongRings(ctx: BossContext): void {
    this.gongFlash = 1.0;
    ctx.playSfx('clock_gong');
    ctx.shake(9);
    const aim = Math.atan2(ctx.heroY - 48 - this.y, ctx.heroX - this.x);
    for (let i = -1; i <= 1; i++) {
      const a = aim + i * 0.25;
      ctx.spawnProjectile({
        x: this.x - 85,
        y: this.y,
        vx: Math.cos(a) * 335 * ctx.speedMult,
        vy: Math.sin(a) * 335 * ctx.speedMult,
        radius: 26,
        damage: 1,
        parryable: i === 0,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'sound_ring',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: i === 0 ? PARRY_PINK : '#ffcb59',
        angle: a,
        spin: 0,
        wobblePhase: i,
      });
    }
  }

  private attackBells(ctx: BossContext): void {
    ctx.playSfx('bell');
    for (let i = 0; i < 3; i++) {
      const isPink = i === 0;
      ctx.spawnProjectile({
        x: this.x - 95,
        y: this.y - 30,
        vx: -(240 + i * 95) * ctx.speedMult,
        vy: -310 - i * 60,
        radius: 21,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6.5,
        maxLife: 6.5,
        kind: 'pearl',
        gravity: 740,
        bounce: true,
        bounceCount: 4,
        color: isPink ? PARRY_PINK : '#ebb242',
        angle: 0,
        spin: 0,
        wobblePhase: i,
      });
    }
  }

  private attackLightning(ctx: BossContext): void {
    ctx.playSfx('clock_tick');
    const xs = [
      Math.max(120, Math.min(820, ctx.heroX)),
      Math.max(120, Math.min(820, ctx.heroX + (ctx.heroX > 460 ? -220 : 220))),
    ];
    for (const sx of xs) {
      ctx.spawnProjectile({
        x: sx,
        y: GROUND_Y * 0.5,
        vx: 0,
        vy: 0,
        radius: 36,
        width: 58,
        height: GROUND_Y + 40,
        damage: 1,
        parryable: false,
        parried: false,
        life: 1.5,
        maxLife: 1.5,
        telegraph: 0.85,
        kind: 'lightning_bolt',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: '#ffe585',
        angle: 0,
        spin: 0,
        wobblePhase: 0,
      });
    }
  }

  private attackSpiralGears(ctx: BossContext): void {
    ctx.playSfx('clock_gong');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + this.time;
      const isPink = i % 3 === 0;
      ctx.spawnProjectile({
        x: this.x,
        y: this.y,
        vx: Math.cos(a) * 260 * ctx.speedMult,
        vy: Math.sin(a) * 260 * ctx.speedMult,
        radius: 19,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'gear',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#e5b340',
        angle: a,
        spin: 9,
        wobblePhase: i,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, frame: number, time: number): void {
    drawGroundShadow(ctx, this.x, GROUND_Y, GROUND_Y - this.y - 80, 108);
    ctx.save();
    ctx.translate(this.x, this.y);
    const wobble = boil(73, frame, 1.4);
    const isHit = this.hitFlash > 0;

    // ── PHASE 2: GIANT SWINGING HOURGLASS GOLEM! ─────────────────
    if (this.phase === 2 && !this.knockedOut) {
      ctx.rotate(Math.sin(time * 2.4) * 0.22);
      ctx.fillStyle = isHit ? '#fffdf5' : '#94f0ff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      // Top glass bulb
      ctx.beginPath();
      ctx.moveTo(-76, -110);
      ctx.lineTo(76, -110);
      ctx.lineTo(14, 0);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Bottom glass bulb with golden sand!
      ctx.fillStyle = '#ebb242';
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(76, 110);
      ctx.lineTo(-76, 110);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Brass end caps
      ctx.fillStyle = '#b87c2c';
      ctx.fillRect(-92, -128, 184, 24);
      ctx.strokeRect(-92, -128, 184, 24);
      ctx.fillRect(-92, 104, 184, 24);
      ctx.strokeRect(-92, 104, 184, 24);
      drawPieEye(ctx, -26 + wobble, -56, 16, 20, -0.3, 0, -1, 0.85);
      drawPieEye(ctx, 26 + wobble, -56, 16, 20, -0.3, 0, -1, 0.85);
      ctx.restore();
      return;
    }

    // ── PHASE 3: BLAZING CLOCKWORK SUN CORE! ─────────────────────
    if (this.phase === 3) {
      drawComicStar(ctx, 0, 0, 152, 92, 14, time * 2.8, isHit ? '#fffdf5' : '#ff9d1c', INK, 4.5);
      drawComicStar(ctx, 0, 0, 116, 76, 10, -time * 3.4, isHit ? '#fffdf5' : '#ffe066', INK, 4);
      ctx.fillStyle = '#fff5cc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(wobble, 0, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const dizzy = this.knockedOut ? time : -1;
      drawPieEye(ctx, -26, -16, 18, 22, -0.3, 0, -1, 1.0, false, dizzy);
      drawPieEye(ctx, 26, -16, 18, 22, -0.3, 0, -1, 1.0, false, dizzy);
      ctx.fillStyle = '#381e15';
      ctx.beginPath();
      ctx.arc(0, 22, 26, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (this.knockedOut) {
        for (let i = 0; i < 4; i++) {
          const a = time * 5 + (i * Math.PI * 2) / 4;
          drawComicStar(ctx, Math.cos(a) * 86, -135 + Math.sin(a) * 18, 14, 6, 5, time * 4, '#ffe066', INK, 2);
        }
      }
      ctx.restore();
      return;
    }

    // Swinging giant brass pendulum beneath!
    ctx.save();
    ctx.rotate(Math.sin(time * (2.6 + this.phase * 0.8)) * 0.45);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(0, 185);
    ctx.stroke();
    ctx.fillStyle = '#e6b13c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 188, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Rotating outer brass gear teeth!
    drawComicStar(ctx, 0, 0, 126, 102, 12, time * (this.phase === 3 ? 2.4 : 0.9), isHit ? '#fff7da' : '#b87c2c', INK, 4);

    // Ornate Clockface Circle
    ctx.fillStyle = isHit ? '#fffdf2' : '#f7ebd0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(wobble, 0, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gold Rim Ring
    ctx.strokeStyle = '#d99f33';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(wobble, 0, 86, 0, Math.PI * 2);
    ctx.stroke();

    // Hour tick marks
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 68, Math.sin(a) * 68);
      ctx.lineTo(Math.cos(a) * 80, Math.sin(a) * 80);
      ctx.stroke();
    }

    // Mustache clock hands!
    ctx.save();
    ctx.rotate(time * (this.phase === 3 ? 5.2 : 2.1));
    ctx.strokeStyle = '#241a14';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -68);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-time * 0.8);
    ctx.strokeStyle = '#b82e24';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(48, 0);
    ctx.stroke();
    ctx.restore();

    // Expressive eyes on clockface!
    drawPieEye(ctx, -32 + wobble, -18, 17, 21, -0.3, 0, -1, this.phase >= 2 ? 0.9 : 0.4, false, this.knockedOut ? time : -1);
    drawPieEye(ctx, 28 + wobble, -18, 17, 21, -0.3, 0, -1, this.phase >= 2 ? 0.9 : 0.4, false, this.knockedOut ? time : -1);

    // Center grinning brass mouth
    ctx.fillStyle = '#381e15';
    ctx.beginPath();
    ctx.arc(0, 26, 26, 0.1, Math.PI - 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin alarm bells on top
    [-58, 58].forEach((bx) => {
      ctx.fillStyle = '#f0c456';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(bx, -94 + Math.sin(time * 28) * this.gongFlash * 8, 28, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    if (this.knockedOut) {
      for (let i = 0; i < 4; i++) {
        const a = time * 5 + (i * Math.PI * 2) / 4;
        drawComicStar(ctx, Math.cos(a) * 86, -130 + Math.sin(a) * 18, 14, 6, 5, time * 4, '#ffe066', INK, 2);
      }
    }

    ctx.restore();
  }
}
