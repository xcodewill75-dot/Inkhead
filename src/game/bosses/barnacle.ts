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

// BOSS 3: CAPTAIN BARNACLE CRAB — THE SUNKEN ADMIRAL
// Phase 1: All Hands! — rolling barrels, arcing clam cannonballs (pink buoys!), rushing tide wave
// Phase 2: Submerged Periscope — dives behind the pier firing torpedo-fish, leaping swordfish, pink jellyfish
// Phase 3: Kraken Hornpipe — brass foghorn soundwave rings, sky lightning-bolts (telegraphed!), bouncing pearls

export class CaptainBarnacle implements BossController {
  readonly id = 'barnacle' as const;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number;
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;

  private x = 985;
  private y = GROUND_Y;
  private submerge = 0; // 0 = full pier height, 1 = peeking periscope in phase 2
  private time = 0;
  private attackTimer = 1.4;
  private attackIndex = 0;
  private clawSnap = 0;
  private hornBlow = 0;

  constructor(difficulty: Difficulty) {
    this.maxHp = Math.round(5400 * DIFFICULTY_INFO[difficulty].hpMult);
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, 1 - this.hp / this.maxHp));
  }

  getHitboxes(): BossHitbox[] {
    if (this.knockedOut) return [];
    const drop = this.submerge * 135;
    return [
      { x: this.x, y: this.y - 108 + drop * 0.65, rx: 105, ry: this.submerge > 0.5 ? 72 : 108, contactDamage: true },
    ];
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
      size: 6 + Math.random() * 6,
      grow: -8,
      life: 0.25,
      maxLife: 0.25,
      color: '#a8e6f0',
      kind: 'bubble',
      rotation: 0,
      spin: 0,
      gravity: -80,
    });

    const ratio = this.hp / this.maxHp;
    if (this.phase === 1 && ratio <= 0.66) {
      this.phase = 2;
      this.attackTimer = 1.25;
      ctx.onPhaseChange(2);
      ctx.playSfx('shatter_crash');
      ctx.shake(15);
      for (let i = 0; i < 22; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 140,
          y: GROUND_Y - 60,
          vx: (Math.random() - 0.5) * 420,
          vy: -220 - Math.random() * 260,
          size: 14,
          grow: 4,
          life: 0.9,
          maxLife: 0.9,
          color: '#a8f0ff',
          kind: 'bubble',
          rotation: 0,
          spin: 0,
          gravity: -60,
        });
      }
    } else if (this.phase === 2 && ratio <= 0.33) {
      this.phase = 3;
      this.attackTimer = 1.1;
      ctx.onPhaseChange(3);
      ctx.playSfx('fire_burn');
      ctx.shake(17);
      for (let i = 0; i < 24; i++) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 150,
          y: GROUND_Y - 110,
          vx: (Math.random() - 0.5) * 380,
          vy: -190 - Math.random() * 260,
          size: 15,
          grow: -4,
          life: 0.95,
          maxLife: 0.95,
          color: i % 2 === 0 ? '#7de0eb' : '#ffe066',
          kind: 'star',
          rotation: Math.random() * 6,
          spin: 9,
          gravity: 160,
        });
      }
    }
    return true;
  }

  onParry(ctx: BossContext): void {
    this.score += 180;
    ctx.spawnParticle({
      x: this.x - 100,
      y: this.y - 140,
      vx: -40,
      vy: -90,
      size: 16,
      grow: 18,
      life: 0.5,
      maxLife: 0.5,
      color: PARRY_PINK,
      kind: 'bubble',
      rotation: 0,
      spin: 0,
      gravity: -50,
    });
  }

  startKnockout(ctx: BossContext): void {
    this.knockedOut = true;
    this.knockoutTimer = 0;
    ctx.playSfx('barnacle_horn');
    ctx.shake(16);
    for (let i = 0; i < 28; i++) {
      ctx.spawnParticle({
        x: this.x + (Math.random() - 0.5) * 180,
        y: this.y - 110 + (Math.random() - 0.5) * 120,
        vx: (Math.random() - 0.5) * 380,
        vy: -140 - Math.random() * 280,
        size: 10 + Math.random() * 14,
        grow: 4,
        life: 1.0 + Math.random() * 0.5,
        maxLife: 1.5,
        color: i % 3 === 0 ? '#7de0eb' : i % 3 === 1 ? '#e8b648' : CREAM,
        kind: i % 2 === 0 ? 'bubble' : 'confetti',
        rotation: Math.random() * 6,
        spin: (Math.random() - 0.5) * 8,
        gravity: i % 2 === 0 ? -90 : 280,
      });
    }
  }

  update(dt: number, ctx: BossContext): void {
    this.time += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.clawSnap > 0) this.clawSnap = Math.max(0, this.clawSnap - dt * 2.8);
    if (this.hornBlow > 0) this.hornBlow = Math.max(0, this.hornBlow - dt * 1.8);

    if (this.knockedOut) {
      this.knockoutTimer += dt;
      this.submerge = Math.min(0.68, this.submerge + dt * 0.35);
      if (Math.random() < 0.45) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 140,
          y: GROUND_Y - 12,
          vx: (Math.random() - 0.5) * 60,
          vy: -110 - Math.random() * 90,
          size: 8 + Math.random() * 12,
          grow: 6,
          life: 0.7,
          maxLife: 0.7,
          color: '#b8f2ff',
          kind: 'bubble',
          rotation: 0,
          spin: 0,
          gravity: -60,
        });
      }
      return;
    }

    const targetSub = this.phase === 2 ? 0.62 : 0;
    this.submerge += (targetSub - this.submerge) * Math.min(1, dt * 3.5);
    this.x = 985 + Math.sin(this.time * (this.phase === 3 ? 2.0 : 1.1)) * (this.phase === 2 ? 65 : 34);

    this.attackTimer -= dt * ctx.speedMult;
    if (this.attackTimer <= 0) {
      const idx = this.attackIndex++;
      if (this.phase === 1) {
        if (idx % 3 === 0) this.attackRollingBarrels(ctx);
        else if (idx % 3 === 1) this.attackClamMortar(ctx, 3);
        else this.attackTideWave(ctx);
        this.attackTimer = 2.05;
      } else if (this.phase === 2) {
        if (idx % 3 === 0) this.attackTorpedoFish(ctx);
        else if (idx % 3 === 1) this.attackJellyfish(ctx);
        else this.attackSwordfishArc(ctx);
        this.attackTimer = 1.85;
      } else {
        if (idx % 3 === 0) this.attackFoghornRings(ctx);
        else if (idx % 3 === 1) {
          this.attackLightningSquall(ctx);
          this.attackTideWave(ctx);
        } else {
          this.attackBouncingPearls(ctx);
        }
        this.attackTimer = 1.5;
      }
    }
  }

  private attackRollingBarrels(ctx: BossContext): void {
    this.clawSnap = 1.0;
    ctx.playSfx('barnacle_cannon');
    for (let i = 0; i < 2; i++) {
      const isPink = i === 1;
      ctx.spawnProjectile({
        x: this.x - 120 - i * 110,
        y: GROUND_Y - 26,
        vx: -(285 + i * 55) * ctx.speedMult,
        vy: i === 1 ? -190 : 0,
        radius: 26,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6,
        maxLife: 6,
        kind: 'barrel',
        gravity: 720,
        bounce: true,
        bounceCount: 4,
        color: isPink ? PARRY_PINK : '#7e4e2a',
        angle: 0,
        spin: -7,
        wobblePhase: i,
      });
    }
  }

  private attackClamMortar(ctx: BossContext, count: number): void {
    this.clawSnap = 0.85;
    ctx.playSfx('barnacle_cannon');
    for (let i = 0; i < count; i++) {
      const isPink = i === 1;
      ctx.spawnProjectile({
        x: this.x - 95,
        y: this.y - 165,
        vx: -230 - i * 125,
        vy: -420 - (i % 2) * 85,
        radius: 22,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 5.5,
        maxLife: 5.5,
        kind: isPink ? 'buoy' : 'clam',
        gravity: 780,
        bounce: true,
        bounceCount: 2,
        color: isPink ? PARRY_PINK : '#8a5d8e',
        angle: 0,
        spin: 5,
        wobblePhase: i,
      });
    }
  }

  private attackTideWave(ctx: BossContext): void {
    this.clawSnap = 1.0;
    ctx.playSfx('barnacle_bubble');
    ctx.shake(7);
    ctx.spawnProjectile({
      x: this.x - 130,
      y: GROUND_Y - 40,
      vx: -365 * ctx.speedMult,
      vy: 0,
      radius: 34,
      damage: 1,
      parryable: false,
      parried: false,
      life: 4.5,
      maxLife: 4.5,
      kind: 'tide_wave',
      gravity: 0,
      bounce: false,
      bounceCount: 0,
      color: '#3a9eb3',
      angle: 0,
      spin: 0,
      wobblePhase: 0,
    });
  }

  private attackTorpedoFish(ctx: BossContext): void {
    ctx.playSfx('barnacle_bubble');
    const lanes = [GROUND_Y - 62, GROUND_Y - 160, GROUND_Y - 245];
    for (let i = 0; i < 3; i++) {
      ctx.spawnProjectile({
        x: this.x - 100 - i * 130,
        y: lanes[i],
        vx: -(370 + i * 30) * ctx.speedMult,
        vy: 0,
        radius: 20,
        damage: 1,
        parryable: false,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'torpedo',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: '#517e8a',
        angle: 0,
        spin: 0,
        wobblePhase: i,
      });
    }
  }

  private attackJellyfish(ctx: BossContext): void {
    ctx.playSfx('barnacle_bubble');
    for (let i = 0; i < 3; i++) {
      const isPink = i !== 1;
      ctx.spawnProjectile({
        x: this.x - 110 - i * 140,
        y: GROUND_Y - 190 - (i % 2) * 85,
        vx: -200 * ctx.speedMult,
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
        color: isPink ? PARRY_PINK : '#56d1c6',
        angle: 0,
        spin: 0,
        wobblePhase: i * 1.8,
      });
    }
  }

  private attackSwordfishArc(ctx: BossContext): void {
    ctx.playSfx('barnacle_clack');
    for (let i = 0; i < 2; i++) {
      ctx.spawnProjectile({
        x: 240 + i * 340,
        y: GROUND_Y + 20,
        vx: 140 * (i === 0 ? 1 : -1),
        vy: -590,
        radius: 22,
        damage: 1,
        parryable: i === 1,
        parried: false,
        life: 4,
        maxLife: 4,
        kind: 'swordfish',
        gravity: 780,
        bounce: false,
        bounceCount: 0,
        color: i === 1 ? PARRY_PINK : '#367591',
        angle: 0,
        spin: 0,
        wobblePhase: 0,
      });
    }
  }

  private attackFoghornRings(ctx: BossContext): void {
    this.hornBlow = 1.0;
    ctx.playSfx('barnacle_horn');
    ctx.shake(10);
    const aim = Math.atan2(ctx.heroY - 56 - (this.y - 160), ctx.heroX - this.x);
    for (let i = -1; i <= 1; i++) {
      const a = aim + i * 0.25;
      ctx.spawnProjectile({
        x: this.x - 95,
        y: this.y - 160,
        vx: Math.cos(a) * 340 * ctx.speedMult,
        vy: Math.sin(a) * 340 * ctx.speedMult,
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
        color: i === 0 ? PARRY_PINK : '#f0c456',
        angle: a,
        spin: 0,
        wobblePhase: i,
      });
    }
  }

  private attackLightningSquall(ctx: BossContext): void {
    ctx.playSfx('barnacle_horn');
    const xs = [
      Math.max(120, Math.min(820, ctx.heroX)),
      Math.max(120, Math.min(820, ctx.heroX + (ctx.heroX > 460 ? -210 : 210))),
    ];
    for (const sx of xs) {
      ctx.spawnProjectile({
        x: sx,
        y: GROUND_Y * 0.5,
        vx: 0,
        vy: 0,
        radius: 34,
        width: 56,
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
        color: '#9cf2ff',
        angle: 0,
        spin: 0,
        wobblePhase: Math.random() * 10,
      });
    }
  }

  private attackBouncingPearls(ctx: BossContext): void {
    ctx.playSfx('barnacle_clack');
    for (let i = 0; i < 3; i++) {
      const isPink = i === 0;
      ctx.spawnProjectile({
        x: this.x - 105,
        y: this.y - 140,
        vx: -(240 + i * 95) * ctx.speedMult,
        vy: -310 - i * 65,
        radius: 22,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 7,
        maxLife: 7,
        kind: 'pearl',
        gravity: 690,
        bounce: true,
        bounceCount: 5,
        color: isPink ? PARRY_PINK : '#f7f1e3',
        angle: 0,
        spin: 0,
        wobblePhase: i,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, frame: number, time: number): void {
    const drop = this.submerge * 135;
    drawGroundShadow(ctx, this.x, GROUND_Y, 0, 128);
    const wobble = boil(57, frame, 1.5);
    const isHit = this.hitFlash > 0;

    // ── PHASE 2: BRASS PERISCOPE SUBMARINE! ──────────────────────
    if (this.phase === 2 && !this.knockedOut) {
      ctx.save();
      ctx.translate(this.x, GROUND_Y - 12);
      ctx.fillStyle = isHit ? '#fff6dc' : '#2e5d75';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      // Sub hull peeking over waves
      ctx.beginPath();
      ctx.ellipse(wobble, -38, 128, 72, 0, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Periscope turret
      ctx.fillStyle = '#e5b340';
      ctx.fillRect(-16, -158, 32, 88);
      ctx.strokeRect(-16, -158, 32, 88);
      ctx.beginPath();
      ctx.roundRect(-52, -172, 54, 34, 8);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -36, -155, 11, 13, -0.3, 0, -1, 0.7);
      // Glowing portholes
      [-64, 0, 64].forEach((px) => {
        ctx.fillStyle = '#92f0ff';
        ctx.beginPath();
        ctx.arc(px, -38, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
      return;
    }

    // ── PHASE 3: COLOSSAL KRAKEN MONSTER! ────────────────────────
    if (this.phase === 3) {
      ctx.save();
      ctx.translate(this.x, GROUND_Y);
      // Thrashing kraken tentacles!
      [-120, -68, 68, 120].forEach((tx, idx) => {
        const sway = Math.sin(time * 5 + idx * 1.4) * 32;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 30;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx * 0.5, -20);
        ctx.quadraticCurveTo(tx + sway, -120, tx * 1.15 - sway, -210 + (idx % 2) * 35);
        ctx.stroke();
        ctx.strokeStyle = isHit ? '#fff5dc' : '#1f7078';
        ctx.lineWidth = 20;
        ctx.stroke();
      });
      // Giant squid dome head
      ctx.fillStyle = isHit ? '#fff5dc' : '#1a5d66';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(wobble, -148, 102, 118, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const dizzy = this.knockedOut ? time : -1;
      drawPieEye(ctx, -38 + wobble, -142, 24, 28, -0.3, 0, -1, 1.0, false, dizzy);
      drawPieEye(ctx, 38 + wobble, -142, 24, 28, -0.3, 0, -1, 1.0, false, dizzy);
      ctx.fillStyle = '#0f2429';
      ctx.beginPath();
      ctx.arc(0, -88, 36, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (this.knockedOut) {
        for (let i = 0; i < 4; i++) {
          const a = time * 5 + (i * Math.PI * 2) / 4;
          drawComicStar(ctx, Math.cos(a) * 86, -280 + Math.sin(a) * 18, 13, 6, 5, time * 4, '#ffe066', INK, 2);
        }
      }
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1280, GROUND_Y + 8);
    ctx.clip();

    ctx.translate(this.x, this.y + drop);
    const shell = isHit ? '#fff5dc' : '#b83f2e';
    const coat = isHit ? '#fff0c4' : '#20455e';

    if (this.knockedOut) {
      ctx.rotate(Math.sin(this.knockoutTimer * 6) * 0.08);
    }

    // ── CRAB LEGS ─────────────────────────────────────────────
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 2; i++) {
        const lift = Math.sin(time * 5 + i * 2 + side) * 8;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * 72, -46 + i * 16);
        ctx.quadraticCurveTo(side * 124, -68 + lift + i * 12, side * 132, -8 + i * 8);
        ctx.stroke();
        ctx.strokeStyle = shell;
        ctx.lineWidth = 10;
        ctx.stroke();
      }
    });

    // ── GIANT CANNON CLAW (Left) ──────────────────────────────
    ctx.save();
    ctx.translate(-92, -102);
    ctx.rotate(-0.18 + this.clawSnap * 0.55);
    ctx.fillStyle = shell;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    // Lower jaw
    ctx.beginPath();
    ctx.ellipse(-46, 18, 52, 22, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Upper snapping pincer
    ctx.save();
    ctx.rotate(-0.32 - this.clawSnap * 0.45);
    ctx.beginPath();
    ctx.ellipse(-52, -18, 58, 28, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Brass cannon rim on claw tip
    ctx.fillStyle = '#e5b340';
    ctx.beginPath();
    ctx.ellipse(-98, -14, 10, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // ── BRASS FOGHORN ARM (Right) ─────────────────────────────
    ctx.save();
    ctx.translate(88, -104);
    ctx.rotate(this.hornBlow * -0.32);
    ctx.fillStyle = '#e2af3b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(54, -44);
    ctx.lineTo(58, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // ── ADMIRAL CRAB SHELL & NAVAL COAT ───────────────────────
    ctx.fillStyle = shell;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(wobble, -118, 104, 88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Double-breasted Prussian blue admiral coat
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.roundRect(-84, -102, 168, 74, 24);
    ctx.fill();
    ctx.stroke();
    // Gold buttons & epaulettes
    ctx.fillStyle = '#f0c456';
    [-22, 22].forEach((bx) => {
      ctx.beginPath();
      ctx.arc(bx, -78, 7, 0, Math.PI * 2);
      ctx.arc(bx, -54, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Golden anchor emblem
    ctx.strokeStyle = '#f0c456';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.lineTo(0, -48);
    ctx.moveTo(-12, -78);
    ctx.lineTo(12, -78);
    ctx.stroke();

    // ── PERISCOPE EYE-STALKS & EXPRESSIVE EYES ────────────────
    const angry = this.phase === 3 ? 1 : this.phase === 2 ? 0.55 : 0.3;
    const dizzy = this.knockedOut ? time : -1;
    [-38, 30].forEach((ex) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(ex, -172);
      ctx.lineTo(ex, -210);
      ctx.stroke();
      ctx.strokeStyle = shell;
      ctx.lineWidth = 9;
      ctx.stroke();
      drawPieEye(ctx, ex + wobble, -214, 18, 22, -0.35, 0.12, -1, angry, false, dizzy);
    });

    // Bushy salty white sea-captain beard!
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-56, -124);
    ctx.quadraticCurveTo(-40, -76, 0, -90);
    ctx.quadraticCurveTo(40, -76, 56, -124);
    ctx.quadraticCurveTo(0, -138, -56, -124);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // ── ADMIRAL BICORNE HAT (Flies spinning on KO!) ───────────
    ctx.save();
    if (this.knockedOut) {
      ctx.translate(-35, -245 - this.knockoutTimer * 40);
      ctx.rotate(this.knockoutTimer * 4);
    } else {
      ctx.translate(0, -238);
    }
    ctx.fillStyle = '#1f2e3b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-82, 8);
    ctx.quadraticCurveTo(-30, -56, 0, -40);
    ctx.quadraticCurveTo(30, -56, 82, 8);
    ctx.quadraticCurveTo(0, 22, -82, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0c456';
    ctx.beginPath();
    ctx.arc(0, -12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Tiny SOS surrender flag on knockout
    if (this.knockedOut) {
      for (let i = 0; i < 3; i++) {
        const a = time * 4 + (i * Math.PI * 2) / 3;
        drawComicStar(ctx, Math.cos(a) * 80, -255 + Math.sin(a) * 16, 12, 5, 5, time * 3, '#ffe066', INK, 2);
      }
      ctx.save();
      ctx.translate(64, -180);
      ctx.rotate(Math.sin(time * 9) * 0.28);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -78);
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.rect(0, -78, 56, 34);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b82e24';
      ctx.font = 'bold 18px "Yeseva One", serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOS', 28, -55);
      ctx.restore();
    }

    ctx.restore();
  }
}
