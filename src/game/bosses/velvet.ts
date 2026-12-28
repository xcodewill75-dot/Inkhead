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

// BOSS 2: MADAME VELVET — THE GRAND PUPPETEER
// Phase 1: Curtain Call — gliding opera masks, silk fan volleys, pink soprano note orbs
// Phase 2: The Puppet Show — dancing wooden marionette soldiers + spotlight telegraph beams + bouncing notes
// Phase 3: Encore Finale — cracked porcelain mask opens to starry void, spiraling sheet music + parryable encore roses!

export class MadameVelvet implements BossController {
  readonly id = 'velvet' as const;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number;
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;

  private x = 960;
  private y = 330;
  private baseX = 950;
  private baseY = 310;
  private time = 0;
  private attackTimer = 1.5;
  private attackIndex = 0;
  private maskOpen = 0;
  private curtainDropY = -200; // comedic bonk curtain during knockout!
  private fanWave = 0;

  constructor(difficulty: Difficulty) {
    this.maxHp = Math.round(4600 * DIFFICULTY_INFO[difficulty].hpMult);
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, 1 - this.hp / this.maxHp));
  }

  getHitboxes(): BossHitbox[] {
    if (this.knockedOut) return [];
    return [{ x: this.x, y: this.y, rx: 88, ry: 112, contactDamage: true }];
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
      vy: -100 - Math.random() * 140,
      size: 6 + Math.random() * 5,
      grow: -8,
      life: 0.25,
      maxLife: 0.25,
      color: '#ff90c6',
      kind: 'spark',
      rotation: 0,
      spin: 8,
      gravity: 160,
    });

    const ratio = this.hp / this.maxHp;
    if (this.phase === 1 && ratio <= 0.66) {
      this.phase = 2;
      this.attackTimer = 1.25;
      ctx.onPhaseChange(2);
      ctx.playSfx('shatter_crash');
      ctx.shake(15);
      for (let i = 0; i < 20; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 100,
          y: this.y + (Math.random() - 0.5) * 100,
          vx: (Math.random() - 0.5) * 380,
          vy: -160 - Math.random() * 260,
          size: 12 + Math.random() * 10,
          grow: -6,
          life: 0.9,
          maxLife: 0.9,
          color: i % 2 === 0 ? '#a8294a' : CREAM,
          kind: 'feathers',
          rotation: Math.random() * 6,
          spin: 8,
          gravity: 220,
        });
      }
    } else if (this.phase === 2 && ratio <= 0.33) {
      this.phase = 3;
      this.attackTimer = 1.1;
      ctx.onPhaseChange(3);
      ctx.playSfx('fire_burn');
      ctx.shake(17);
      for (let i = 0; i < 22; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 120,
          y: this.y + (Math.random() - 0.5) * 120,
          vx: (Math.random() - 0.5) * 320,
          vy: -180 - Math.random() * 220,
          size: 14,
          grow: -4,
          life: 0.85,
          maxLife: 0.85,
          color: i % 2 === 0 ? '#ffe066' : '#ff6ec7',
          kind: 'star',
          rotation: Math.random() * 6,
          spin: 9,
          gravity: 110,
        });
      }
    }
    return true;
  }

  onParry(ctx: BossContext): void {
    this.score += 170;
    ctx.spawnParticle({
      x: this.x - 80,
      y: this.y - 40,
      vx: -40,
      vy: -80,
      size: 16,
      grow: 18,
      life: 0.45,
      maxLife: 0.45,
      color: PARRY_PINK,
      kind: 'heart',
      rotation: 0,
      spin: 3,
      gravity: 0,
    });
  }

  startKnockout(ctx: BossContext): void {
    this.knockedOut = true;
    this.knockoutTimer = 0;
    this.curtainDropY = -180;
    ctx.playSfx('velvet_bonk');
    ctx.shake(16);
    for (let i = 0; i < 26; i++) {
      ctx.spawnParticle({
        x: this.x + (Math.random() - 0.5) * 160,
        y: this.y + (Math.random() - 0.5) * 120,
        vx: (Math.random() - 0.5) * 380,
        vy: -160 - Math.random() * 280,
        size: 11 + Math.random() * 9,
        grow: -4,
        life: 1.0 + Math.random() * 0.4,
        maxLife: 1.4,
        color: i % 3 === 0 ? '#a8294a' : i % 3 === 1 ? '#f0c65d' : CREAM,
        kind: i % 2 === 0 ? 'feathers' : 'confetti',
        rotation: Math.random() * 6,
        spin: (Math.random() - 0.5) * 9,
        gravity: 230,
      });
    }
  }

  update(dt: number, ctx: BossContext): void {
    this.time += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.fanWave > 0) this.fanWave = Math.max(0, this.fanWave - dt * 2.5);

    if (this.knockedOut) {
      this.knockoutTimer += dt;
      // Comedic velvet stage weight drops down!
      this.curtainDropY = Math.min(this.y - 80, this.curtainDropY + 760 * dt);
      return;
    }

    // Graceful floating theatrical figure-8!
    const spd = this.phase === 3 ? 2.1 : this.phase === 2 ? 1.55 : 1.15;
    this.x = this.baseX + Math.sin(this.time * spd * 0.7) * 85;
    this.y = this.baseY + Math.sin(this.time * spd * 1.4) * 58;

    const targetOpen = this.phase === 3 ? 1 : this.phase === 2 ? 0.35 : 0;
    this.maskOpen += (targetOpen - this.maskOpen) * Math.min(1, dt * 4);

    this.attackTimer -= dt * ctx.speedMult;
    if (this.attackTimer <= 0) {
      const idx = this.attackIndex++;
      if (this.phase === 1) {
        if (idx % 3 === 0) this.attackSilkFans(ctx, 4);
        else if (idx % 3 === 1) this.attackOperaMasks(ctx);
        else this.attackNotesStream(ctx, 4);
        this.attackTimer = 2.0;
      } else if (this.phase === 2) {
        if (idx % 3 === 0) this.attackPuppetSoldiers(ctx);
        else if (idx % 3 === 1) this.attackSpotlights(ctx);
        else this.attackNotesStream(ctx, 5);
        this.attackTimer = 1.95;
      } else {
        if (idx % 3 === 0) this.attackEncoreSpiral(ctx);
        else if (idx % 3 === 1) {
          this.attackSpotlights(ctx);
          this.attackSilkFans(ctx, 5);
        } else {
          this.attackEncoreRoses(ctx);
        }
        this.attackTimer = 1.55;
      }
    }
  }

  private attackSilkFans(ctx: BossContext, count: number): void {
    this.fanWave = 1.0;
    ctx.playSfx('velvet_fan');
    const aim = Math.atan2(ctx.heroY - 48 - this.y, ctx.heroX - this.x);
    const spread = 0.24;
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * spread;
      const a = aim + off;
      const isPink = i === Math.floor(count / 2);
      ctx.spawnProjectile({
        x: this.x - 45,
        y: this.y + 10,
        vx: Math.cos(a) * 340 * ctx.speedMult,
        vy: Math.sin(a) * 340 * ctx.speedMult,
        radius: 20,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'silk_fan',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#a82c4e',
        angle: a,
        spin: 8,
        wobblePhase: i,
      });
    }
  }

  private attackOperaMasks(ctx: BossContext): void {
    ctx.playSfx('velvet_chime');
    for (let i = 0; i < 3; i++) {
      const isPink = i === 1;
      ctx.spawnProjectile({
        x: this.x - 60 - i * 85,
        y: 195 + i * 125,
        vx: -(255 + this.phase * 35) * ctx.speedMult,
        vy: 0,
        radius: 24,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6,
        maxLife: 6,
        kind: 'mask_orb',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : CREAM,
        angle: 0,
        spin: 0,
        wobblePhase: i * 2.1,
      });
    }
  }

  private attackNotesStream(ctx: BossContext, count: number): void {
    ctx.playSfx('velvet_opera');
    for (let i = 0; i < count; i++) {
      const isPink = i % 2 === 1;
      ctx.spawnProjectile({
        x: this.x - 40 - i * 68,
        y: GROUND_Y - 125 - (i % 3) * 85,
        vx: -(285 + i * 18) * ctx.speedMult,
        vy: Math.sin(i) * 40,
        radius: 20,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6,
        maxLife: 6,
        kind: 'note',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#f0c456',
        angle: 0,
        spin: 0,
        wobblePhase: i * 1.1,
      });
    }
  }

  private attackPuppetSoldiers(ctx: BossContext): void {
    ctx.playSfx('velvet_bonk');
    for (let i = 0; i < 2; i++) {
      ctx.spawnProjectile({
        x: 1120 + i * 140,
        y: GROUND_Y - 38,
        vx: -185 * ctx.speedMult,
        vy: -260,
        radius: 26,
        damage: 1,
        parryable: false,
        parried: false,
        life: 8,
        maxLife: 8,
        kind: 'marionette',
        gravity: 780,
        bounce: true,
        bounceCount: 8,
        color: '#b83c32',
        angle: 0,
        spin: 0,
        wobblePhase: i * 3,
        hp: 24,
        maxHp: 24,
        hitFlash: 0,
      });
    }
  }

  private attackSpotlights(ctx: BossContext): void {
    ctx.playSfx('velvet_chime');
    const positions = [
      Math.max(140, Math.min(820, ctx.heroX)),
      Math.max(140, Math.min(820, ctx.heroX + (ctx.heroX > 480 ? -240 : 240))),
    ];
    for (const sx of positions) {
      ctx.spawnProjectile({
        x: sx,
        y: GROUND_Y * 0.5,
        vx: 0,
        vy: 0,
        radius: 42,
        width: 82,
        height: GROUND_Y + 40,
        damage: 1,
        parryable: false,
        parried: false,
        life: 1.65,
        maxLife: 1.65,
        telegraph: 0.92,
        kind: 'spotlight_beam',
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

  private attackEncoreSpiral(ctx: BossContext): void {
    ctx.playSfx('velvet_opera');
    const count = 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + this.time;
      const isPink = i % 3 === 0;
      ctx.spawnProjectile({
        x: this.x,
        y: this.y,
        vx: Math.cos(a) * 265 * ctx.speedMult,
        vy: Math.sin(a) * 265 * ctx.speedMult,
        radius: 19,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'note',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#f0c456',
        angle: a,
        spin: 0,
        wobblePhase: i,
      });
    }
  }

  private attackEncoreRoses(ctx: BossContext): void {
    ctx.playSfx('velvet_fan');
    for (let i = 0; i < 4; i++) {
      const isPink = i % 2 === 0;
      ctx.spawnProjectile({
        x: this.x - 70 - i * 50,
        y: this.y - 60 + i * 45,
        vx: -(240 + i * 45) * ctx.speedMult,
        vy: -240 - i * 50,
        radius: 20,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6,
        maxLife: 6,
        kind: 'rose',
        gravity: 560,
        bounce: true,
        bounceCount: 2,
        color: isPink ? PARRY_PINK : '#b01e3e',
        angle: 0,
        spin: 6.5,
        wobblePhase: i,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, frame: number, time: number): void {
    drawGroundShadow(ctx, this.x, GROUND_Y, GROUND_Y - this.y - 80, 96);
    const wobble = boil(31, frame, 1.5);
    const isHit = this.hitFlash > 0;

    // ── PHASE 2: GIANT JACK-IN-THE-BOX SPRING PUPPET! ───────────
    if (this.phase === 2 && !this.knockedOut) {
      ctx.save();
      ctx.translate(this.x, GROUND_Y);
      // Coiled brass spring rising from wooden stage box
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      const topY = -260 + Math.sin(time * 7) * 32;
      ctx.moveTo(0, -88);
      for (let i = 1; i <= 5; i++) {
        ctx.lineTo(i % 2 === 0 ? -38 : 38, -88 + ((topY + 88) * i) / 5);
      }
      ctx.stroke();

      // Painted striped stage box
      ctx.fillStyle = '#8f2443';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.fillRect(-74, -88, 148, 88);
      ctx.strokeRect(-74, -88, 148, 88);
      ctx.fillStyle = '#f0c456';
      ctx.fillRect(-24, -88, 48, 88);
      ctx.strokeRect(-24, -88, 48, 88);

      // Bouncing Jester Puppet Head
      ctx.translate(0, topY);
      ctx.rotate(Math.sin(time * 5) * 0.14);
      ctx.fillStyle = isHit ? '#fffdf5' : '#f7efe0';
      ctx.beginPath();
      ctx.arc(wobble, -40, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Jester twin horns
      [-1, 1].forEach((side) => {
        ctx.fillStyle = side === -1 ? '#a8294a' : '#f0c456';
        ctx.beginPath();
        ctx.moveTo(side * 22, -82);
        ctx.quadraticCurveTo(side * 86, -110, side * 78, -50);
        ctx.quadraticCurveTo(side * 46, -68, side * 28, -58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(side * 78, -50, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      drawPieEye(ctx, -22, -48, 14, 18, -0.3, 0, -1, 0.7);
      drawPieEye(ctx, 22, -48, 14, 18, -0.3, 0, -1, 0.7);
      ctx.fillStyle = '#c42947';
      ctx.beginPath();
      ctx.arc(0, -16, 20, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // ── PHASE 3: CRACKED COSMIC MOON & STARRY VOID! ─────────────
    if (this.phase === 3) {
      ctx.save();
      ctx.translate(this.x, this.y);
      const r = 108;
      // Glowing purple-gold aura
      const grad = ctx.createRadialGradient(0, 0, 40, 0, 0, 165);
      grad.addColorStop(0, 'rgba(255, 210, 110, 0.5)');
      grad.addColorStop(1, 'rgba(130, 40, 140, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 165, 0, Math.PI * 2);
      ctx.fill();

      // Rotating constellation star ring
      for (let i = 0; i < 8; i++) {
        const a = time * 1.4 + (i * Math.PI * 2) / 8;
        drawComicStar(ctx, Math.cos(a) * 136, Math.sin(a) * 136, 15, 7, 5, time * 3, '#ffe066', INK, 2.2);
      }

      // Crescent-cracked cosmic orb
      ctx.fillStyle = isHit ? '#fffdf5' : '#241236';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(wobble, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden porcelain crescent rim
      ctx.strokeStyle = '#f5ca56';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, r - 10, Math.PI * 0.65, Math.PI * 1.65);
      ctx.stroke();

      const dizzy = this.knockedOut ? time : -1;
      drawPieEye(ctx, -34 + wobble, -22, 20, 25, -0.35, 0, -1, 0.95, false, dizzy);
      drawPieEye(ctx, 34 + wobble, -22, 20, 25, -0.35, 0, -1, 0.95, false, dizzy);
      ctx.fillStyle = '#ff6ec7';
      ctx.beginPath();
      ctx.arc(0, 26, 36, 0.08, Math.PI - 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (this.knockedOut) {
        ctx.fillStyle = '#7b1d35';
        ctx.beginPath();
        ctx.roundRect(-105, -24, 210, 46, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f0c65d';
        ctx.font = 'bold 22px "Yeseva One", serif';
        ctx.textAlign = 'center';
        ctx.fillText('FINALE!', 0, 8);
      }
      ctx.restore();
      return;
    }

    // ── PHASE 1: ORIGINAL OPERA DIVA ────────────────────────────
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 224, 155, 0.72)';
    ctx.lineWidth = 2.4;
    [-62, -26, 26, 62].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(this.x + ox * 0.7, 0);
      ctx.lineTo(this.x + ox, this.y - 55);
      ctx.stroke();
    });
    ctx.restore();

    ctx.save();
    ctx.translate(this.x, this.y);
    const dressColor = isHit ? '#fff3d4' : '#8f2443';

    const featherColors = ['#f0c65d', '#b82c4e', CREAM, '#c94c79'];
    for (let i = -3; i <= 3; i++) {
      ctx.save();
      ctx.translate(0, -82);
      ctx.rotate(i * 0.28 + Math.sin(time * 4 + i) * 0.05);
      ctx.fillStyle = isHit ? '#fff8e2' : featherColors[(i + 3) % featherColors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -56, 15, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = dressColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-48, -10);
    ctx.quadraticCurveTo(-96 + wobble, 56, -72, 118);
    ctx.quadraticCurveTo(-30, 102 + Math.sin(time * 6) * 8, 0, 122);
    ctx.quadraticCurveTo(32, 102 - Math.sin(time * 6) * 8, 74, 118);
    ctx.quadraticCurveTo(98 - wobble, 56, 48, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CREAM;
    for (let p = -3; p <= 3; p++) {
      ctx.beginPath();
      ctx.arc(p * 12, 14 + Math.cos(p * 0.4) * 6, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    [-1, 1].forEach((side) => {
      const wave = Math.sin(time * 4.5 + side) * 20 + this.fanWave * 28;
      const ax = side * 98;
      const ay = 10 + wave * side;
      drawRubberLimb(ctx, side * 42, 4, side * 78, 34, ax, ay, 9, INK);
      drawGlove(ctx, ax, ay, 1.15, side > 0 ? 0.2 : Math.PI - 0.2, false);
      if (side === -1) {
        ctx.save();
        ctx.translate(ax - 8, ay);
        ctx.rotate(-0.4 + this.fanWave * 0.9);
        ctx.fillStyle = '#c83457';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 38, Math.PI * 0.75, Math.PI * 1.45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    });

    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.fillStyle = isHit ? '#fffdf5' : '#f7efe0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (side === -1) {
        ctx.moveTo(0, -98);
        ctx.bezierCurveTo(-58, -96, -70, -18, 0, 22);
        ctx.lineTo(0, -98);
      } else {
        ctx.moveTo(0, -98);
        ctx.bezierCurveTo(58, -96, 70, -18, 0, 22);
        ctx.lineTo(0, -98);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(218, 68, 108, 0.42)';
      ctx.beginPath();
      ctx.arc(side * 34, -18, 11, 0, Math.PI * 2);
      ctx.fill();
      drawPieEye(ctx, side * 26, -48, 14, 18, -0.3, 0.1, -1, 0.25);
      ctx.restore();
    });

    ctx.fillStyle = '#c42947';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(-8, -16, 0, -8);
    ctx.quadraticCurveTo(8, -16, 22, -4);
    ctx.quadraticCurveTo(0, 12, -22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f0c456';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-36, -86);
    ctx.lineTo(-28, -112);
    ctx.lineTo(-10, -96);
    ctx.lineTo(0, -124);
    ctx.lineTo(10, -96);
    ctx.lineTo(28, -112);
    ctx.lineTo(36, -86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
