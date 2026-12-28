import {
  BossContext,
  BossController,
  BossHitbox,
  Difficulty,
  DIFFICULTY_INFO,
  GROUND_Y,
  WORLD_W,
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

// BOSS 1: SIR KETTLETON — 3 COMPLETELY DIFFERENT FORMS!
// Phase 1: Brass Teapot Baron (right side) — steam rings, sugar cubes, ladle shockwave
//   -> Teapot tips & FALLS with SHATTER_CRASH sound & flying porcelain/copper shards!
// Phase 2: GIANT SUGAR CUBE with expressive face (center stage!) — radial crystal shards,
//   twin ground-sliding sugar rushes, pink syrup drops!
//   -> Sugar cube IGNITES & BURNS with FIRE_BURN sound & rising flames!
// Phase 3: MELTED CARAMEL MONSTER (dripping amber goop!) — falling caramel rain from above,
//   sweeping sticky tidal waves both directions, rapid parryable pink ember sparks!

export class SirKettleton implements BossController {
  readonly id = 'kettleton' as const;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number;
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;

  private x = 975;
  private y = GROUND_Y;
  private baseX = 975;
  private time = 0;
  private attackTimer = 1.4;
  private attackIndex = 0;
  private telegraphWhistle = 0;
  private ladleSwing = 0;
  private lidOpen = 0;
  private hopVy = 0;
  private hopY = 0;
  private steamEmitTimer = 0;

  // Dramatic multi-form transition states!
  private fallProgress = 0; // 0..1 while teapot tips & crashes down
  private crashPlayed = false;
  private burnProgress = 0; // 0..1 while sugar cube ignites & melts into caramel
  private form = 1; // 1 = teapot, 2 = sugar cube, 3 = caramel monster
  private shatterPieces: { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; life: number }[] = [];

  constructor(difficulty: Difficulty) {
    this.maxHp = Math.round(4200 * DIFFICULTY_INFO[difficulty].hpMult);
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, 1 - this.hp / this.maxHp));
  }

  getHitboxes(): BossHitbox[] {
    if (this.knockedOut) return [];
    if (this.phase === 2 && this.fallProgress < 0.85) return [];
    if (this.phase === 3 && this.burnProgress < 0.85) return [];
    const curY = this.y - this.hopY;
    if (this.form === 1) {
      return [
        { x: this.x, y: curY - 115, rx: 95, ry: 112, contactDamage: true },
        { x: this.x - 102, y: curY - 140, rx: 32, ry: 22, contactDamage: false },
      ];
    }
    if (this.form === 2) {
      return [{ x: this.x, y: curY - 94, rx: 86, ry: 88, contactDamage: true }];
    }
    return [{ x: this.x, y: curY - 104, rx: 96, ry: 92, contactDamage: true }];
  }

  onHit(damage: number, bx: number, by: number, ctx: BossContext): boolean {
    if (this.knockedOut) return false;
    if (this.phase === 2 && this.fallProgress < 0.85) return false;
    if (this.phase === 3 && this.burnProgress < 0.85) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.hitFlash = 0.09;
    this.score += Math.round(damage * 10);
    ctx.spawnParticle({
      x: bx,
      y: by,
      vx: (Math.random() - 0.5) * 180,
      vy: -80 - Math.random() * 140,
      size: 6 + Math.random() * 5,
      grow: -10,
      life: 0.24,
      maxLife: 0.24,
      color: this.form === 3 ? '#ffb84d' : this.form === 2 ? '#ffffff' : '#ffd97a',
      kind: 'spark',
      rotation: Math.random() * 6,
      spin: 8,
      gravity: 220,
    });

    const ratio = this.hp / this.maxHp;
    if (this.phase === 1 && ratio <= 0.66) {
      this.phase = 2;
      this.fallProgress = 0.01;
      this.crashPlayed = false;
      this.attackTimer = 1.9;
      this.attackIndex = 0;
      ctx.onPhaseChange(2);
      ctx.shake(12);
    } else if (this.phase === 2 && ratio <= 0.33) {
      this.phase = 3;
      this.burnProgress = 0.01;
      this.attackTimer = 1.8;
      this.attackIndex = 0;
      ctx.playSfx('fire_burn');
      ctx.onPhaseChange(3);
      ctx.shake(14);
    }
    return true;
  }

  onParry(ctx: BossContext): void {
    this.score += 150;
    ctx.spawnParticle({
      x: this.x,
      y: this.y - 160,
      vx: -40,
      vy: -90,
      size: 16,
      grow: 20,
      life: 0.5,
      maxLife: 0.5,
      color: PARRY_PINK,
      kind: 'star',
      rotation: 0,
      spin: 5,
      gravity: 0,
    });
  }

  startKnockout(ctx: BossContext): void {
    this.knockedOut = true;
    this.knockoutTimer = 0;
    ctx.playSfx('shatter_crash');
    ctx.shake(18);
    for (let i = 0; i < 30; i++) {
      ctx.spawnParticle({
        x: this.x + (Math.random() - 0.5) * 140,
        y: this.y - 110 + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 440,
        vy: -160 - Math.random() * 320,
        size: 12 + Math.random() * 12,
        grow: -5,
        life: 1.2 + Math.random() * 0.4,
        maxLife: 1.6,
        color: i % 3 === 0 ? '#e69524' : i % 3 === 1 ? '#ffb84d' : CREAM,
        kind: i % 2 === 0 ? 'confetti' : 'steam',
        rotation: Math.random() * 6,
        spin: (Math.random() - 0.5) * 10,
        gravity: 340,
      });
    }
  }

  update(dt: number, ctx: BossContext): void {
    this.time += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.ladleSwing > 0) this.ladleSwing = Math.max(0, this.ladleSwing - dt * 2.4);
    if (this.telegraphWhistle > 0) this.telegraphWhistle = Math.max(0, this.telegraphWhistle - dt);

    // Update flying teapot shards
    for (let i = this.shatterPieces.length - 1; i >= 0; i--) {
      const s = this.shatterPieces[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 980 * dt;
      s.rot += s.vr * dt;
      s.life -= dt;
      if (s.life <= 0) this.shatterPieces.splice(i, 1);
    }

    if (this.knockedOut) {
      this.knockoutTimer += dt;
      return;
    }

    // ── TRANSITION 1 -> 2: Teapot Falls & SHATTERS! ───────────────
    if (this.phase === 2 && this.form === 1) {
      this.fallProgress = Math.min(1, this.fallProgress + dt * 1.15);
      if (this.fallProgress >= 0.52 && !this.crashPlayed) {
        this.crashPlayed = true;
        ctx.playSfx('shatter_crash');
        ctx.shake(20);
        // Spawn tumbling copper & porcelain shards!
        for (let i = 0; i < 16; i++) {
          this.shatterPieces.push({
            x: this.x + (Math.random() - 0.5) * 80,
            y: GROUND_Y - 70 - Math.random() * 60,
            vx: (Math.random() - 0.5) * 520,
            vy: -240 - Math.random() * 360,
            r: 12 + Math.random() * 14,
            rot: Math.random() * 6,
            vr: (Math.random() - 0.5) * 14,
            life: 1.5,
          });
        }
        for (let i = 0; i < 18; i++) {
          ctx.spawnParticle({
            x: this.x + (Math.random() - 0.5) * 100,
            y: GROUND_Y - 40,
            vx: (Math.random() - 0.5) * 280,
            vy: -90 - Math.random() * 190,
            size: 16 + Math.random() * 16,
            grow: 18,
            life: 0.9,
            maxLife: 0.9,
            color: '#f5efe4',
            kind: 'steam',
            rotation: 0,
            spin: 1,
            gravity: -60,
          });
        }
      }
      if (this.fallProgress >= 0.85) {
        this.form = 2;
        this.x = WORLD_W * 0.5;
        this.hopY = 180;
        this.hopVy = 0;
        ctx.shake(12);
      }
      return;
    }

    // ── TRANSITION 2 -> 3: Sugar Cube BURNS into CARAMEL! ─────────
    if (this.phase === 3 && this.form === 2) {
      this.burnProgress = Math.min(1, this.burnProgress + dt * 0.95);
      if (Math.random() < 0.85) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 120,
          y: GROUND_Y - 50 - Math.random() * 110,
          vx: (Math.random() - 0.5) * 120,
          vy: -140 - Math.random() * 220,
          size: 14 + Math.random() * 12,
          grow: -4,
          life: 0.55,
          maxLife: 0.55,
          color: Math.random() < 0.5 ? '#ff6a1a' : '#ffdf5e',
          kind: 'puff',
          rotation: 0,
          spin: 2,
          gravity: -120,
        });
      }
      if (this.burnProgress >= 0.85) {
        this.form = 3;
        this.x = WORLD_W * 0.5;
        ctx.shake(15);
      }
      return;
    }

    // Physics for boss hops
    if (this.hopY > 0 || this.hopVy !== 0) {
      this.hopY += this.hopVy * dt;
      this.hopVy -= 1180 * dt;
      if (this.hopY <= 0) {
        this.hopY = 0;
        this.hopVy = 0;
        ctx.shake(this.form === 2 ? 11 : 7);
        ctx.playSfx(this.form === 2 ? 'kettle_clang' : 'land');
        if (this.form === 2) {
          this.attackSugarTwinSlide(ctx);
        }
      }
    }

    // Movement by form!
    if (this.form === 1) {
      this.x = this.baseX + Math.sin(this.time * 1.15) * 28;
      this.lidOpen += (0.08 - this.lidOpen) * Math.min(1, dt * 4);
      this.steamEmitTimer -= dt;
      if (this.steamEmitTimer <= 0) {
        this.steamEmitTimer = 0.28;
        ctx.spawnParticle({
          x: this.x - 10 + (Math.random() - 0.5) * 30,
          y: this.y - this.hopY - 236,
          vx: -25,
          vy: -95,
          size: 13,
          grow: 18,
          life: 0.7,
          maxLife: 0.7,
          color: '#f7efe0',
          kind: 'steam',
          rotation: 0,
          spin: 0.8,
          gravity: -40,
        });
      }
    } else if (this.form === 2) {
      // Giant Sugar Cube stays in the center area shifting playfully!
      this.x = WORLD_W * 0.5 + Math.sin(this.time * 1.55) * 145;
    } else {
      // Melted Caramel Monster slowly glides & bubbles!
      this.x = WORLD_W * 0.5 + Math.sin(this.time * 1.9) * 185;
      if (Math.random() < 0.22) {
        ctx.spawnParticle({
          x: this.x + (Math.random() - 0.5) * 120,
          y: GROUND_Y - 120 - Math.random() * 60,
          vx: (Math.random() - 0.5) * 60,
          vy: 40,
          size: 8,
          grow: -4,
          life: 0.65,
          maxLife: 0.65,
          color: '#d9811e',
          kind: 'bubble',
          rotation: 0,
          spin: 0,
          gravity: 340,
        });
      }
    }

    // DISTINCT ATTACK PATTERNS PER FORM!
    this.attackTimer -= dt * ctx.speedMult;
    if (this.attackTimer <= 0) {
      const idx = this.attackIndex++;
      if (this.form === 1) {
        if (idx % 3 === 0) this.attackSugarCubes(ctx, 2);
        else if (idx % 3 === 1) this.attackSteamRings(ctx, 3);
        else this.attackLadleShockwave(ctx);
        this.attackTimer = 2.05;
      } else if (this.form === 2) {
        // SUGAR CUBE attacks — completely different from teapot!
        if (idx % 3 === 0) {
          this.hopVy = 540; // jumps up & slams down releasing twin ground slides!
        } else if (idx % 3 === 1) {
          this.attackSugarRadialBurst(ctx);
        } else {
          this.attackSyrupArcs(ctx);
        }
        this.attackTimer = 1.95;
      } else {
        // CARAMEL MONSTER attacks — totally unique!
        if (idx % 3 === 0) {
          this.attackCaramelRain(ctx);
        } else if (idx % 3 === 1) {
          this.attackCaramelWavesBothWays(ctx);
        } else {
          this.attackCaramelSparkSpiral(ctx);
        }
        this.attackTimer = 1.65;
      }
    }
  }

  // ── FORM 1 (TEAPOT) ATTACKS ──────────────────────────────────
  private attackSugarCubes(ctx: BossContext, count: number): void {
    ctx.playSfx('kettle_clang');
    for (let i = 0; i < count; i++) {
      const isPink = i === count - 1;
      ctx.spawnProjectile({
        x: this.x - 108,
        y: this.y - 148,
        vx: -265 - i * 80,
        vy: -260 - i * 95,
        radius: 22,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 6.5,
        maxLife: 6.5,
        kind: 'sugar',
        gravity: 860,
        bounce: true,
        bounceCount: 3,
        color: isPink ? PARRY_PINK : CREAM,
        angle: 0,
        spin: isPink ? -4.5 : 4.2,
        wobblePhase: Math.random() * 6,
      });
    }
  }

  private attackSteamRings(ctx: BossContext, count: number): void {
    this.telegraphWhistle = 0.35;
    ctx.playSfx('kettle_whistle');
    const lanes = [GROUND_Y - 58, GROUND_Y - 148, GROUND_Y - 228];
    for (let i = 0; i < count; i++) {
      ctx.spawnProjectile({
        x: this.x - 115 - i * 110,
        y: lanes[i % lanes.length],
        vx: -360 * ctx.speedMult,
        vy: 0,
        radius: 23,
        damage: 1,
        parryable: i === Math.floor(count / 2),
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'steam_ring',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: i === Math.floor(count / 2) ? PARRY_PINK : '#f4e7cb',
        angle: 0,
        spin: 0,
        wobblePhase: i * 1.4,
      });
    }
  }

  private attackLadleShockwave(ctx: BossContext): void {
    this.ladleSwing = 1.0;
    ctx.playSfx('kettle_clang');
    ctx.shake(8);
    ctx.spawnProjectile({
      x: this.x - 110,
      y: GROUND_Y - 34,
      vx: -390 * ctx.speedMult,
      vy: 0,
      radius: 28,
      damage: 1,
      parryable: false,
      parried: false,
      life: 4,
      maxLife: 4,
      kind: 'shockwave',
      gravity: 0,
      bounce: false,
      bounceCount: 0,
      color: '#eb9d3e',
      angle: 0,
      spin: 0,
      wobblePhase: 0,
    });
  }

  // ── FORM 2 (GIANT SUGAR CUBE) ATTACKS ────────────────────────
  private attackSugarTwinSlide(ctx: BossContext): void {
    [-1, 1].forEach((dir) => {
      ctx.spawnProjectile({
        x: this.x + dir * 65,
        y: GROUND_Y - 26,
        vx: dir * 380 * ctx.speedMult,
        vy: 0,
        radius: 22,
        damage: 1,
        parryable: dir === -1,
        parried: false,
        life: 4,
        maxLife: 4,
        kind: 'sugar',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: dir === -1 ? PARRY_PINK : '#ffffff',
        angle: 0,
        spin: dir * 6,
        wobblePhase: 0,
      });
    });
  }

  private attackSugarRadialBurst(ctx: BossContext): void {
    ctx.playSfx('kettle_clang');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + this.time * 0.4;
      const isPink = i % 3 === 0;
      ctx.spawnProjectile({
        x: this.x,
        y: GROUND_Y - 96,
        vx: Math.cos(a) * 285 * ctx.speedMult,
        vy: Math.sin(a) * 285 * ctx.speedMult,
        radius: 17,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 4.5,
        maxLife: 4.5,
        kind: 'sugar',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#f7f5f0',
        angle: a,
        spin: 8,
        wobblePhase: i,
      });
    }
  }

  private attackSyrupArcs(ctx: BossContext): void {
    ctx.playSfx('kettle_steam');
    for (let i = -2; i <= 2; i++) {
      const isPink = i === 0;
      ctx.spawnProjectile({
        x: this.x,
        y: GROUND_Y - 148,
        vx: i * 135 * ctx.speedMult,
        vy: -430 - Math.abs(i) * 40,
        radius: 18,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'tea_drop',
        gravity: 820,
        bounce: true,
        bounceCount: 1,
        color: isPink ? PARRY_PINK : '#f2d0e6',
        angle: 0,
        spin: 3,
        wobblePhase: i,
      });
    }
  }

  // ── FORM 3 (MELTED CARAMEL MONSTER) ATTACKS ──────────────────
  private attackCaramelRain(ctx: BossContext): void {
    ctx.playSfx('fire_burn');
    for (let i = 0; i < 6; i++) {
      const isPink = i === 2;
      ctx.spawnProjectile({
        x: 140 + i * 195 + (Math.random() - 0.5) * 60,
        y: -30 - (i % 2) * 80,
        vx: (Math.random() - 0.5) * 60,
        vy: 180 + Math.random() * 90,
        radius: 20,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 5,
        maxLife: 5,
        kind: 'tea_drop',
        gravity: 340,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#d47919',
        angle: Math.PI,
        spin: 0,
        wobblePhase: i,
      });
    }
  }

  private attackCaramelWavesBothWays(ctx: BossContext): void {
    ctx.playSfx('kettle_steam');
    ctx.shake(9);
    [-1, 1].forEach((dir) => {
      ctx.spawnProjectile({
        x: this.x + dir * 70,
        y: GROUND_Y - 36,
        vx: dir * 395 * ctx.speedMult,
        vy: 0,
        radius: 30,
        damage: 1,
        parryable: false,
        parried: false,
        life: 4.5,
        maxLife: 4.5,
        kind: 'tide_wave',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: '#c96f16',
        angle: 0,
        spin: 0,
        wobblePhase: 0,
      });
    });
  }

  private attackCaramelSparkSpiral(ctx: BossContext): void {
    ctx.playSfx('kettle_clang');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + this.time;
      const isPink = i % 2 === 0;
      ctx.spawnProjectile({
        x: this.x,
        y: GROUND_Y - 110,
        vx: Math.cos(a) * 290 * ctx.speedMult,
        vy: Math.sin(a) * 290 * ctx.speedMult,
        radius: 16,
        damage: 1,
        parryable: isPink,
        parried: false,
        life: 4.8,
        maxLife: 4.8,
        kind: 'cinder',
        gravity: 0,
        bounce: false,
        bounceCount: 0,
        color: isPink ? PARRY_PINK : '#ff981c',
        angle: a,
        spin: 9,
        wobblePhase: i,
      });
    }
  }

  draw(ctx: CanvasRenderingContext2D, frame: number, time: number): void {
    const curY = this.y - this.hopY;
    const isHit = this.hitFlash > 0;
    const wobble = boil(7, frame, this.form === 3 ? 2.4 : 1.3);

    // Draw flying copper/porcelain shards from teapot shattering!
    for (const s of this.shatterPieces) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = '#c97832';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -s.r);
      ctx.lineTo(s.r * 0.9, s.r * 0.6);
      ctx.lineTo(-s.r * 0.8, s.r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (this.form === 1) {
      this.drawTeapotForm(ctx, curY, time, wobble, isHit);
    } else if (this.form === 2) {
      this.drawSugarCubeForm(ctx, curY, time, wobble, isHit);
    } else {
      this.drawCaramelMonsterForm(ctx, curY, time, wobble, isHit);
    }
  }

  private drawTeapotForm(ctx: CanvasRenderingContext2D, curY: number, time: number, wobble: number, isHit: boolean): void {
    drawGroundShadow(ctx, this.x, this.y, this.hopY, 108);
    ctx.save();
    ctx.translate(this.x, curY);

    // Tip over & fall down during 1->2 transition!
    if (this.phase === 2 && this.fallProgress > 0) {
      const f = Math.min(1, this.fallProgress / 0.52);
      ctx.rotate(-f * Math.PI * 0.65);
      ctx.translate(0, f * 55);
      if (this.fallProgress > 0.52) ctx.restore();
      if (this.fallProgress > 0.52) return;
    }

    const bodyBase = isHit ? '#fff6dc' : '#c97832';
    const bodyShade = isHit ? '#ffeaad' : '#944a1c';
    const breathe = Math.sin(time * 4.5) * 0.04;
    ctx.scale(1 + breathe, 1 - breathe);

    // Handle
    ctx.strokeStyle = INK;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(92, -120, 56, -Math.PI * 0.45, Math.PI * 0.48);
    ctx.stroke();
    ctx.strokeStyle = bodyBase;
    ctx.lineWidth = 14;
    ctx.stroke();

    // Boots
    const step = Math.sin(time * 5) * 8;
    [-46, 46].forEach((lx, i) => {
      const sy = i === 0 ? step : -step;
      drawRubberLimb(ctx, lx, -36, lx * 1.12, -18, lx + (i === 0 ? -8 : 8), -8 + Math.max(-6, sy), 14, INK);
      ctx.fillStyle = '#3a291f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(lx + (i === 0 ? -12 : 4), -8 + Math.max(-6, sy), 28, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Spout
    ctx.save();
    ctx.translate(-82, -135 + wobble * 0.5);
    ctx.rotate(this.telegraphWhistle > 0 ? 0.25 : 0);
    ctx.fillStyle = bodyBase;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(10, 32);
    ctx.quadraticCurveTo(-48, 22, -62, -26);
    ctx.lineTo(-42, -38);
    ctx.quadraticCurveTo(-24, -10, 14, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ebb646';
    ctx.beginPath();
    ctx.ellipse(-52, -32, 16, 8, -0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Belly
    ctx.fillStyle = bodyBase;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(wobble, -118, 98, 96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bodyShade;
    ctx.beginPath();
    ctx.ellipse(42, -105, 86, 102, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0a938';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(-110, -76, 220, 22);
    ctx.strokeRect(-110, -76, 220, 22);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(wobble, -118, 98, 96, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Lid
    ctx.save();
    ctx.translate(52, -206);
    ctx.rotate(this.lidOpen * 0.85);
    ctx.fillStyle = '#ebb646';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-52, 0, 62, 18, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b33824';
    ctx.beginPath();
    ctx.arc(-52, -24, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Face & monocle
    drawPieEye(ctx, -32 + wobble, -142, 19, 24, -0.35, 0.1, -1, 0.35);
    drawPieEye(ctx, 20 + wobble, -142, 19, 24, -0.35, 0.1, -1, 0.35);
    ctx.strokeStyle = '#f5ca56';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-32 + wobble, -142, 23, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(-6 + wobble, -110);
      ctx.quadraticCurveTo(side * 42, -126, side * 66, -98);
      ctx.quadraticCurveTo(side * 52, -86, side * 30, -98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Ladle arm
    const armAngle = -0.3 + this.ladleSwing * 1.55;
    ctx.save();
    ctx.translate(40, -108);
    ctx.rotate(armAngle);
    drawRubberLimb(ctx, 0, 0, -45, 22, -85, 58, 12, INK);
    drawGlove(ctx, -85, 58, 1.4, 2.4, false);
    ctx.strokeStyle = '#d9a43d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-85, 58);
    ctx.lineTo(-140, 12);
    ctx.stroke();
    ctx.fillStyle = '#b8682a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-146, 6, 18, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawSugarCubeForm(ctx: CanvasRenderingContext2D, curY: number, time: number, wobble: number, isHit: boolean): void {
    drawGroundShadow(ctx, this.x, this.y, this.hopY, 102);
    ctx.save();
    ctx.translate(this.x, curY - 94);
    const burning = this.phase === 3 && this.burnProgress > 0;
    const tilt = Math.sin(time * 4) * 0.06;
    ctx.rotate(tilt);

    const fill = isHit ? '#fffdf5' : burning ? '#ff8e38' : '#fcf8f2';
    const sideShade = isHit ? '#f5ecd8' : burning ? '#c94c14' : '#e0d6cc';

    // 3D isometric-style giant sugar cube!
    ctx.fillStyle = fill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-84 + wobble, -84, 168, 168, 18);
    ctx.fill();
    ctx.stroke();

    // Top crystal highlight bevel
    ctx.fillStyle = sideShade;
    ctx.beginPath();
    ctx.moveTo(64, -84);
    ctx.lineTo(84, -84);
    ctx.lineTo(84, 84);
    ctx.lineTo(64, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute crystal sparkles on cube!
    drawComicStar(ctx, -48, -50, 11, 5, 4, time * 3, '#ffd9e8', INK, 1.8);
    drawComicStar(ctx, 42, 48, 9, 4, 4, -time * 2, '#ffd9e8', INK, 1.8);

    // Goofy angry sugar cube face!
    drawPieEye(ctx, -28 + wobble, -18, 19, 24, -0.25, 0.1, -1, 0.85, false, burning ? time : -1);
    drawPieEye(ctx, 24 + wobble, -18, 19, 24, -0.25, 0.1, -1, 0.85, false, burning ? time : -1);

    // Wide jagged sugar grin!
    ctx.fillStyle = '#3d1d1d';
    ctx.beginPath();
    ctx.roundRect(-42, 24, 84, 28, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let t = -28; t <= 24; t += 18) {
      ctx.fillRect(t, 24, 12, 12);
    }

    // Little cartoon gloved arms!
    [-1, 1].forEach((side) => {
      const hy = Math.sin(time * 8 + side) * 16;
      drawRubberLimb(ctx, side * 80, 0, side * 112, -20 + hy, side * 124, 18 + hy, 12, INK);
      drawGlove(ctx, side * 124, 18 + hy, 1.35, side > 0 ? 0 : Math.PI, false);
    });

    // Burning orange flames climbing up during transition to caramel!
    if (burning) {
      for (let i = -2; i <= 2; i++) {
        const fh = 55 + this.burnProgress * 95 + Math.sin(time * 22 + i) * 18;
        ctx.fillStyle = i % 2 === 0 ? '#ff5514' : '#ffdf4d';
        ctx.beginPath();
        ctx.moveTo(i * 30 - 18, -70);
        ctx.quadraticCurveTo(i * 30, -70 - fh, i * 30 + 18, -70);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawCaramelMonsterForm(ctx: CanvasRenderingContext2D, curY: number, time: number, wobble: number, isHit: boolean): void {
    drawGroundShadow(ctx, this.x, this.y, 0, 126);
    ctx.save();
    ctx.translate(this.x, curY - 94);
    if (this.knockedOut) {
      ctx.scale(1.18, 0.58 + Math.sin(time * 8) * 0.08);
    }

    const base = isHit ? '#fff3cc' : '#c96f16';
    const gloss = isHit ? '#fffbe0' : '#ffbb3d';
    const drip1 = Math.sin(time * 5) * 14;
    const drip2 = Math.cos(time * 4.2) * 12;

    // Melted dripping caramel pool base!
    ctx.fillStyle = base;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-118, 92);
    ctx.quadraticCurveTo(-112, -30, -56, -86);
    ctx.quadraticCurveTo(-24, -124 + drip1, 0, -96);
    ctx.quadraticCurveTo(28, -130 - drip2, 62, -84);
    ctx.quadraticCurveTo(116, -24, 122, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy amber melted highlights
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.ellipse(-42, -34, 22, 34, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(38, 12, 16, 28, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Dripping goop stalactites on forehead
    [-46, -6, 36].forEach((dx, i) => {
      const len = 24 + Math.sin(time * 6 + i * 2) * 10;
      ctx.fillStyle = '#e89620';
      ctx.beginPath();
      ctx.moveTo(dx - 10, -78);
      ctx.quadraticCurveTo(dx, -78 + len, dx + 10, -78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Fierce glowing eyes & melting grin!
    const dizzy = this.knockedOut ? time : -1;
    drawPieEye(ctx, -34 + wobble, -18, 22, 26, -0.3, 0.1, -1, 0.95, false, dizzy);
    drawPieEye(ctx, 32 + wobble, -18, 22, 26, -0.3, 0.1, -1, 0.95, false, dizzy);

    ctx.fillStyle = '#3b150b';
    ctx.beginPath();
    ctx.arc(0, 34, 38, 0.08, Math.PI - 0.08);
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
  }
}
