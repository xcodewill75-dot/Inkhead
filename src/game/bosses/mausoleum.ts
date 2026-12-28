import {
  BossContext,
  BossController,
  BossHitbox,
  Difficulty,
  GROUND_Y,
  StageId,
  WORLD_W,
} from '../types';
import { CREAM, INK, PARRY_PINK, drawComicStar } from '../drawUtils';

// CUPHEAD MAUSOLEUM PARRY CHALLENGE (Mausoleum I & II)
// Weapons don't stop ghosts — ONLY double-jump parrying!
// Defeat every incoming pink ghost before it reaches the glowing Golden Urn at center stage!

export class MausoleumCrypt implements BossController {
  readonly id: StageId;
  readonly maxHp: number;
  readonly phaseMarkers = [0.66, 0.33];
  hp: number; // ghosts remaining to parry!
  phase = 1;
  knockedOut = false;
  knockoutTimer = 0;
  hitFlash = 0;
  score = 0;
  combo = 0;
  isTimeUp = false;

  private urnX = WORLD_W * 0.5;
  private urnY = GROUND_Y - 62;
  private spawnTimer = 1.0;
  private fastMode: boolean;
  private urnHp = 3;
  private urnFlash = 0;
  private time = 0;

  constructor(stageId: 'mausoleum_1' | 'mausoleum_2', difficulty: Difficulty) {
    this.id = stageId;
    this.fastMode = stageId === 'mausoleum_2';
    this.maxHp =
      (this.fastMode ? 10 : 7) + (difficulty === 'expert' ? 3 : difficulty === 'simple' ? -1 : 0);
    this.hp = this.maxHp;
  }

  getPhaseProgress(): number {
    return Math.max(0, Math.min(1, 1 - this.hp / this.maxHp));
  }

  getHitboxes(): BossHitbox[] {
    return [];
  }

  onHit(): boolean {
    // Weapons intentionally do nothing in Mausoleum — pure parry skill!
    return false;
  }

  onParry(ctx: BossContext): void {
    this.hp = Math.max(0, this.hp - 1);
    this.score += 250;
    this.combo++;
    const progress = this.getPhaseProgress();
    this.phase = progress > 0.66 ? 3 : progress > 0.33 ? 2 : 1;
    ctx.spawnText({
      x: this.urnX,
      y: this.urnY - 96,
      vy: -60,
      text: `${this.maxHp - this.hp}/${this.maxHp}`,
      color: PARRY_PINK,
      life: 0.75,
      maxLife: 0.75,
      scale: 1.3,
    });
  }

  startKnockout(ctx: BossContext): void {
    this.knockedOut = true;
    this.knockoutTimer = 0;
    ctx.playSfx('super_art');
    ctx.shake(12);
    for (let i = 0; i < 32; i++) {
      ctx.spawnParticle({
        x: this.urnX,
        y: this.urnY - 20,
        vx: (Math.random() - 0.5) * 420,
        vy: -180 - Math.random() * 280,
        size: 12 + Math.random() * 8,
        grow: -4,
        life: 1.3,
        maxLife: 1.3,
        color: i % 2 === 0 ? '#ffe066' : PARRY_PINK,
        kind: 'star',
        rotation: 0,
        spin: 8,
        gravity: 160,
      });
    }
  }

  update(dt: number, ctx: BossContext): void {
    this.time += dt;
    if (this.urnFlash > 0) this.urnFlash -= dt;
    if (this.knockedOut) {
      this.knockoutTimer += dt;
      return;
    }

    this.spawnTimer -= dt * ctx.speedMult;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.fastMode ? 1.25 : 1.75;
      const sides = this.fastMode && Math.random() < 0.45 ? [-1, 1] : [Math.random() < 0.5 ? -1 : 1];
      for (const side of sides) {
        const startX = side === -1 ? -40 : WORLD_W + 40;
        const startY = GROUND_Y - 120 - Math.random() * 195;
        const dx = this.urnX - startX;
        const dy = this.urnY - startY;
        const dist = Math.hypot(dx, dy) || 1;
        const spd = (this.fastMode ? 175 : 132) * ctx.speedMult;
        ctx.spawnProjectile({
          x: startX,
          y: startY,
          vx: (dx / dist) * spd,
          vy: (dy / dist) * spd,
          radius: 30,
          damage: 1,
          parryable: true,
          parried: false,
          life: 12,
          maxLife: 12,
          kind: 'ghost',
          gravity: 0,
          bounce: false,
          bounceCount: 0,
          color: PARRY_PINK,
          angle: 0,
          spin: 0,
          wobblePhase: Math.random() * 6,
        });
      }
    }
  }

  // Called by engine if an unparried ghost reaches the urn
  damageUrn(): boolean {
    this.urnHp--;
    this.urnFlash = 0.4;
    return this.urnHp <= 0;
  }

  draw(ctx: CanvasRenderingContext2D, _frame: number, time: number): void {
    ctx.save();
    ctx.translate(this.urnX, this.urnY);

    // Golden Chalice glow halo!
    const pulse = 1 + Math.sin(time * 4) * 0.08;
    const grad = ctx.createRadialGradient(0, -10, 12, 0, -10, 86 * pulse);
    grad.addColorStop(0, this.urnFlash > 0 ? 'rgba(255,90,90,0.65)' : 'rgba(255,228,125,0.52)');
    grad.addColorStop(1, 'rgba(255,228,125,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -10, 86 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Urn HP rings around pedestal
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < this.urnHp ? '#ffdf6b' : '#4a3d38';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc((i - 1) * 24, 52, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (this.knockedOut) {
      drawComicStar(ctx, 0, -24, 38, 16, 6, time * 3, '#fff099', INK, 3);
    }

    // Subtle floating parry hint banner above urn
    if (!this.knockedOut && this.time < 6) {
      ctx.font = 'bold 20px "Yeseva One", serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.strokeText('2× JUMP = PARRY!', 0, -125);
      ctx.fillStyle = CREAM;
      ctx.fillText('2× JUMP = PARRY!', 0, -125);
    }

    ctx.restore();
  }
}
