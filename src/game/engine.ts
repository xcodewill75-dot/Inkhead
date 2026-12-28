import { ASSET_PATHS, getImage } from './assets';
import { AudioEngine } from './audio';
import { CaptainBarnacle } from './bosses/barnacle';
import { CarnivalGallery } from './bosses/carnival';
import { MasterTicktock } from './bosses/clockmaster';
import { SirKettleton } from './bosses/kettleton';
import { MausoleumCrypt } from './bosses/mausoleum';
import { BaronBoppo } from './bosses/ringmaster';
import { RunAndGunStage } from './bosses/rungun';
import { MadameVelvet } from './bosses/velvet';
import { CREAM, INK, PARRY_PINK, drawGroundShadow } from './drawUtils';
import { FilmOverlay } from './filmOverlay';
import { drawHero } from './heroRenderer';
import { InputManager } from './input';
import { drawEnemyProjectile, drawParticle, drawPlayerBullet } from './projectileRenderer';
import { isBetterRank } from './storage';
import {
  BattlePhase,
  BossContext,
  BossController,
  Difficulty,
  DIFFICULTY_INFO,
  EnemyProjectile,
  FloatingText,
  GROUND_Y,
  GameSettings,
  HeroEntity,
  HudSnapshot,
  InputState,
  Particle,
  PlayerBullet,
  RankGrade,
  STAGES,
  SaveProgress,
  StageId,
  StageMode,
  SuperArtId,
  WORLD_H,
  WORLD_W,
  WeaponId,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onProgressSave: (progress: SaveProgress) => void;
}

const GRAVITY = 2150;
const JUMP_VY = -810;
const RUN_SPEED = 430;
const DASH_SPEED = 870;
const DASH_DURATION = 0.22;
const PARRY_WINDOW = 0.3;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  public audio: AudioEngine;
  public input: InputManager;
  private film: FilmOverlay;

  private settings: GameSettings;
  private progress: SaveProgress;
  private rafId: number | null = null;
  private lastTs = 0;
  private totalTime = 0;
  private hitstopTimer = 0;
  private shakeMag = 0;
  private flashAlpha = 0;
  private hudEmitTimer = 0;
  private iris = 0;
  private irisTarget = 1;

  private stageId: StageId = 'kettleton';
  private stageMode: StageMode = 'boss';
  private difficulty: Difficulty = 'regular';
  private battlePhase: BattlePhase = 'intro';
  private phaseTimer = 0;
  private elapsed = 0;
  private parries = 0;
  private superCount = 0;
  private coinsEarned = 0;
  private unlockedSuperName?: string;
  private introBanner = '';
  private defeatQuote = '';
  private lastRank?: RankGrade;
  private isNewBest = false;
  private bonusFlags = { time: false, hp: false, parry: false, skill: false };
  private defeatProgress = 0;
  private active = false;

  private heroes: HeroEntity[] = [];
  private boss!: BossController;
  private bullets: PlayerBullet[] = [];
  private enemyProjs: EnemyProjectile[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextProjId = 1;
  private activeWeaponSlot: 'A' | 'B' = 'A';
  private onlineRole: 'none' | 'host' | 'guest' = 'none';
  private onOnlineSync?: (payload: {
    x: number;
    y: number;
    facing: 1 | -1;
    anim: HeroEntity['anim'];
    hp: number;
    maxHp: number;
    ghostY: number;
    bossHp?: number;
    bossPhase?: number;
    bossScore?: number;
    bulletEvent?: { x: number; y: number; vx: number; vy: number; weapon: WeaponId; isEx: boolean };
  }) => void;
  private onOnlineDamage?: (damage: number) => void;
  private syncTimer = 0;

  setOnlineBridge(
    role: 'none' | 'host' | 'guest',
    onSync?: typeof this.onOnlineSync,
    onDamage?: (damage: number) => void
  ): void {
    this.onlineRole = role;
    this.onOnlineSync = onSync;
    this.onOnlineDamage = onDamage;
  }

  applyRemotePlayer(data: {
    x: number;
    y: number;
    facing: 1 | -1;
    anim: HeroEntity['anim'];
    hp: number;
    maxHp: number;
    ghostY?: number;
    bulletEvent?: { x: number; y: number; vx: number; vy: number; weapon: WeaponId; isEx: boolean };
  }): void {
    if (this.heroes.length < 2) return;
    const remote = this.onlineRole === 'host' ? this.heroes[1] : this.heroes[0];
    if (!remote) return;
    remote.x = data.x;
    remote.y = data.y;
    remote.facing = data.facing;
    remote.anim = data.anim;
    remote.hp = data.hp;
    remote.maxHp = data.maxHp;
    if (typeof data.ghostY === 'number') remote.ghostY = data.ghostY;
    if (data.bulletEvent) {
      const be = data.bulletEvent;
      this.bullets.push({
        x: be.x,
        y: be.y,
        vx: be.vx,
        vy: be.vy,
        baseDirX: Math.sign(be.vx) || 1,
        baseSpeed: Math.hypot(be.vx, be.vy),
        radius: be.isEx ? 34 : 10,
        damage: be.isEx ? 40 : 8,
        life: 1.5,
        maxLife: 1.5,
        isEx: be.isEx,
        weapon: be.weapon,
        angle: Math.atan2(be.vy, be.vx),
        pierce: be.isEx ? 4 : 1,
        hitIds: new Set(),
      });
    }
  }

  applyRemoteBoss(hp: number, phase?: number, score?: number): void {
    if (!this.boss || this.onlineRole !== 'guest') return;
    if (hp < this.boss.hp) {
      this.boss.hitFlash = 0.06;
    }
    this.boss.hp = Math.max(0, Math.min(this.boss.maxHp, hp));
    if (typeof phase === 'number') this.boss.phase = phase;
    if (typeof score === 'number') this.boss.score = score;
  }

  applyRemoteDamage(damage: number): void {
    if (!this.boss || this.onlineRole !== 'host' || this.battlePhase !== 'active') return;
    const bossCtx = this.makeBossCtx();
    this.boss.onHit(damage, this.boss.getHitboxes()[0]?.x ?? WORLD_W * 0.7, 360, bossCtx);
  }

  private getActiveWeapon(): WeaponId {
    return this.activeWeaponSlot === 'B' && this.progress.equippedWeaponB
      ? this.progress.equippedWeaponB
      : this.progress.equippedWeapon;
  }

  constructor(
    canvas: HTMLCanvasElement,
    settings: GameSettings,
    progress: SaveProgress,
    audio: AudioEngine,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.settings = settings;
    this.progress = progress;
    this.audio = audio;
    this.input = new InputManager();
    this.film = new FilmOverlay();
    this.callbacks = callbacks;
  }

  updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.audio.setVolumes(settings.musicVolume, settings.sfxVolume);
  }

  updateProgress(progress: SaveProgress): void {
    this.progress = progress;
  }

  private createHero(playerIndex: 1 | 2, startX: number, maxHp: number): HeroEntity {
    return {
      playerIndex,
      x: startX,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      w: 44,
      h: 82,
      facing: 1,
      grounded: true,
      ducking: false,
      aimX: 1,
      aimY: 0,
      hp: maxHp,
      maxHp,
      invulnTimer: 0,
      hurtTimer: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashAirUsed: false,
      dashDir: 1,
      parryTimer: 0,
      parryCooldown: 0,
      parrySuccessFlash: 0,
      exTimer: 0,
      shootTimer: 0,
      muzzleTimer: 0,
      cards: 0,
      maxCards: 5,
      cardMeter: 0,
      anim: 'idle',
      animTime: 0,
      blinkTimer: 1.5,
      stepTimer: 0,
      squashX: 1,
      squashY: 1,
      ghostY: GROUND_Y - 24,
      ghostRevivable: false,
      spreadToggle: 0,
    };
  }

  startStage(stageId: StageId, difficulty: Difficulty): void {
    const meta = STAGES.find((s) => s.id === stageId)!;
    this.stageId = stageId;
    this.stageMode = meta.mode;
    this.difficulty = difficulty;
    this.active = true;
    this.battlePhase = 'intro';
    this.phaseTimer = 1.65;
    this.elapsed = 0;
    this.parries = 0;
    this.superCount = 0;
    this.coinsEarned = 0;
    this.unlockedSuperName = undefined;
    this.lastRank = undefined;
    this.isNewBest = false;
    this.defeatQuote = '';
    this.defeatProgress = 0;
    this.bullets = [];
    this.enemyProjs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.flashAlpha = 0;
    this.iris = 0.08;
    this.irisTarget = 1;
    this.introBanner =
      this.settings.language === 'ru'
        ? meta.mode === 'gallery'
          ? 'ПРИГОТОВЬСЯ! ПЛИ!'
          : meta.mode === 'mausoleum'
          ? 'ЗАЩИТИ УРНУ!'
          : meta.mode === 'rungun'
          ? 'ВПЕРЁД! БЕГИ И СТРЕЛЯЙ!'
          : 'ГОТОВЫ? В БОЙ!'
        : meta.mode === 'gallery'
        ? 'READY? FIRE AWAY!'
        : meta.mode === 'mausoleum'
        ? 'PROTECT THE URN!'
        : meta.mode === 'rungun'
        ? 'RUN & GUN!'
        : 'READY? WALLOP!';

    const diff = DIFFICULTY_INFO[difficulty];
    const hpBonus = this.progress.equippedCharm === 'heart' ? 1 : 0;
    const maxHp = diff.playerHp + hpBonus;

    this.heroes = [this.createHero(1, meta.mode === 'mausoleum' ? 300 : 220, maxHp)];
    if (this.settings.coopEnabled || this.onlineRole !== 'none') {
      this.heroes.push(this.createHero(2, meta.mode === 'mausoleum' ? 980 : 145, maxHp));
    }

    if (stageId === 'kettleton') this.boss = new SirKettleton(difficulty);
    else if (stageId === 'velvet') this.boss = new MadameVelvet(difficulty);
    else if (stageId === 'barnacle') this.boss = new CaptainBarnacle(difficulty);
    else if (stageId === 'ringmaster') this.boss = new BaronBoppo(difficulty);
    else if (stageId === 'clockmaster') this.boss = new MasterTicktock(difficulty);
    else if (stageId === 'mausoleum_1' || stageId === 'mausoleum_2') {
      this.boss = new MausoleumCrypt(stageId, difficulty);
    } else if (stageId === 'rungun_1' || stageId === 'rungun_2') {
      this.boss = new RunAndGunStage(stageId, difficulty);
    } else {
      this.boss = new CarnivalGallery(difficulty);
    }

    this.audio.unlock();
    this.audio.playSfx('bell');
    this.audio.playMusic(stageId);

    this.emitHud();
    if (this.rafId === null) {
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  stop(): void {
    this.active = false;
    this.audio.stopShootSound();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  togglePause(): void {
    if (this.battlePhase === 'active') {
      this.battlePhase = 'paused';
      this.audio.stopShootSound();
      this.emitHud();
    } else if (this.battlePhase === 'paused') {
      this.battlePhase = 'active';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  destroy(): void {
    this.stop();
    this.audio.stopShootSound();
    this.input.destroy();
  }

  private loop = (ts: number): void => {
    if (!this.active) return;
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.tick(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private getLivingHero(): HeroEntity {
    return this.heroes.find((h) => h.hp > 0) ?? this.heroes[0];
  }

  private makeBossCtx(): BossContext {
    const target = this.getLivingHero();
    return {
      heroX: target.x,
      heroY: target.y,
      difficulty: this.difficulty,
      speedMult: DIFFICULTY_INFO[this.difficulty].speedMult,
      spawnProjectile: (p) => {
        this.enemyProjs.push({ ...p, id: this.nextProjId++ });
      },
      spawnParticle: (p) => this.particles.push(p),
      spawnText: (t) => this.floatingTexts.push(t),
      shake: (amt) => {
        this.shakeMag = Math.max(this.shakeMag, amt);
      },
      playSfx: (name) => this.audio.playSfx(name),
      onPhaseChange: (phase) => {
        this.audio.playSfx('phase');
        const label =
          this.settings.language === 'ru' ? `ФАЗА ${phase}!` : `PHASE ${phase}!`;
        this.floatingTexts.push({
          x: WORLD_W * 0.5,
          y: 230,
          vy: -36,
          text: label,
          color: '#ffdf6b',
          life: 1.2,
          maxLife: 1.2,
          scale: 1.75,
        });
      },
    };
  }

  private tick(dt: number): void {
    this.totalTime += dt;
    this.film.update(dt);
    this.iris += (this.irisTarget - this.iris) * Math.min(1, dt * 8);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 34);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);

    const { p1, p2, pausePressed } = this.input.pollBoth(
      this.settings.autoFire,
      this.settings.coopEnabled
    );

    if (pausePressed && (this.battlePhase === 'active' || this.battlePhase === 'paused')) {
      this.togglePause();
      return;
    }

    if (this.battlePhase === 'paused') return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    const bossCtx = this.makeBossCtx();

    if (this.battlePhase === 'intro') {
      this.phaseTimer -= dt;
      for (const h of this.heroes) {
        h.animTime += dt;
        h.blinkTimer -= dt;
        if (h.blinkTimer < -2.6) h.blinkTimer = 0.14;
      }
      if (this.phaseTimer <= 0) {
        this.battlePhase = 'active';
        this.introBanner = '';
        this.emitHud();
      }
      return;
    }

    if (this.battlePhase === 'knockout') {
      this.audio.stopShootSound();
      this.phaseTimer -= dt;
      this.boss.update(dt * 0.5, bossCtx);
      this.updateParticlesAndTexts(dt);
      for (const h of this.heroes) {
        if (h.hp > 0) {
          h.anim = 'victory';
          h.animTime += dt;
        }
      }
      if (this.phaseTimer <= 0) {
        this.finishVictory();
      }
      return;
    }

    if (this.battlePhase === 'victory') {
      this.audio.stopShootSound();
      for (const h of this.heroes) {
        if (h.hp > 0) {
          h.anim = 'victory';
          h.animTime += dt;
        }
      }
      this.updateParticlesAndTexts(dt);
      return;
    }

    if (this.battlePhase === 'defeat') {
      this.audio.stopShootSound();
      for (const h of this.heroes) {
        h.anim = 'dead';
        h.ghostY -= 40 * dt;
      }
      this.boss.update(dt * 0.35, bossCtx);
      this.updateParticlesAndTexts(dt);
      return;
    }

    // ── ACTIVE COMBAT ──────────────────────────────────────────
    this.elapsed += dt;
    if (this.onlineRole === 'guest' && this.heroes[1]) {
      this.updateHero(this.heroes[1], dt, p1, bossCtx);
    } else {
      this.updateHero(this.heroes[0], dt, p1, bossCtx);
      if (this.heroes[1] && this.onlineRole === 'none') {
        this.updateHero(this.heroes[1], dt, p2, bossCtx);
      }
    }

    // Drive sequential non-overlapping shoot audio (stops INSTANTLY when released!)
    const localHero = this.onlineRole === 'guest' && this.heroes[1] ? this.heroes[1] : this.heroes[0];
    const p1ActiveShooting =
      localHero.hp > 0 && p1.shootHeld && localHero.dashTimer <= 0 && this.stageMode !== 'mausoleum';
    const p2ActiveShooting =
      this.onlineRole === 'none' &&
      this.heroes[1] &&
      this.heroes[1].hp > 0 &&
      p2.shootHeld &&
      this.heroes[1].dashTimer <= 0 &&
      this.stageMode !== 'mausoleum';
    this.audio.setShootingSound(Boolean(p1ActiveShooting || p2ActiveShooting), this.getActiveWeapon());

    // Emit throttled online co-op sync (~25Hz)
    if (this.onlineRole !== 'none' && this.onOnlineSync) {
      this.syncTimer -= dt;
      if (this.syncTimer <= 0) {
        this.syncTimer = 0.04;
        this.onOnlineSync({
          x: Math.round(localHero.x),
          y: Math.round(localHero.y),
          facing: localHero.facing,
          anim: localHero.anim,
          hp: localHero.hp,
          maxHp: localHero.maxHp,
          ghostY: Math.round(localHero.ghostY),
          ...(this.onlineRole === 'host'
            ? {
                bossHp: Math.round(this.boss.hp),
                bossPhase: this.boss.phase,
                bossScore: this.boss.score,
              }
            : {}),
        });
      }
    }

    this.boss.update(dt, bossCtx);
    this.updateBullets(dt, bossCtx);
    this.updateEnemyProjectiles(dt);
    this.updateParticlesAndTexts(dt);

    // Check Boss Knockout!
    if (this.boss.hp <= 0 && !this.boss.knockedOut) {
      this.audio.stopShootSound();
      this.boss.startKnockout(bossCtx);
      this.enemyProjs = [];
      this.battlePhase = 'knockout';
      this.phaseTimer = 2.65;
      this.audio.playSfx('knockout');
      this.hitstopTimer = 0.22;
      this.shakeMag = 22;
      this.flashAlpha = 0.85;
      // Explosive comic confetti burst!
      for (let i = 0; i < 42; i++) {
        this.particles.push({
          x: WORLD_W * 0.65 + (Math.random() - 0.5) * 320,
          y: 320 + (Math.random() - 0.5) * 180,
          vx: (Math.random() - 0.5) * 620,
          vy: -180 - Math.random() * 380,
          size: 12 + Math.random() * 14,
          grow: -3,
          life: 1.5 + Math.random() * 0.6,
          maxLife: 2.1,
          color: i % 4 === 0 ? '#ffd859' : i % 4 === 1 ? '#e04231' : i % 4 === 2 ? PARRY_PINK : CREAM,
          kind: i % 3 === 0 ? 'star' : 'confetti',
          rotation: Math.random() * 6,
          spin: (Math.random() - 0.5) * 12,
          gravity: 260,
        });
      }
      this.emitHud();
      return;
    }

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.06;
      this.emitHud();
    }
  }

  private updateHero(
    h: HeroEntity,
    dt: number,
    inp: InputState,
    bossCtx: BossContext
  ): void {
    // Fallen teammate ghost slowly rises (revivable in co-op!)
    if (h.hp <= 0) {
      h.anim = 'dead';
      h.ghostY = Math.max(95, h.ghostY - 26 * dt);
      return;
    }

    h.animTime += dt;
    h.squashX += (1 - h.squashX) * Math.min(1, dt * 14);
    h.squashY += (1 - h.squashY) * Math.min(1, dt * 14);
    if (h.invulnTimer > 0) h.invulnTimer -= dt;
    if (h.hurtTimer > 0) h.hurtTimer -= dt;
    if (h.dashCooldown > 0) h.dashCooldown -= dt;
    if (h.parryTimer > 0) h.parryTimer -= dt;
    if (h.parryCooldown > 0) h.parryCooldown -= dt;
    if (h.exTimer > 0) h.exTimer -= dt;
    if (h.shootTimer > 0) h.shootTimer -= dt;
    if (h.muzzleTimer > 0) h.muzzleTimer -= dt;
    if (h.coyoteTimer > 0) h.coyoteTimer -= dt;
    if (h.jumpBufferTimer > 0) h.jumpBufferTimer -= dt;

    // Coffee Mug Charm: passive EX card charge!
    if (this.progress.equippedCharm === 'coffee') {
      this.chargeCard(h, 0.095 * dt);
    }

    h.blinkTimer -= dt;
    if (h.blinkTimer < -2.6) h.blinkTimer = 0.14;

    if (inp.jumpPressed) h.jumpBufferTimer = 0.13;

    // Switch Shot-A <-> Shot-B (Cuphead canonical Tab / LB!)
    if (inp.switchWeaponPressed && this.progress.equippedWeaponB && this.progress.equippedWeaponB !== this.progress.equippedWeapon) {
      this.activeWeaponSlot = this.activeWeaponSlot === 'A' ? 'B' : 'A';
      this.audio.playSfx('click');
      this.floatingTexts.push({
        x: h.x,
        y: h.y - 84,
        vy: -42,
        text: this.activeWeaponSlot === 'A' ? 'SHOT-A' : 'SHOT-B',
        color: this.activeWeaponSlot === 'A' ? '#70e090' : '#64d2ff',
        life: 0.65,
        maxLife: 0.65,
        scale: 1.05,
      });
    }

    if (Math.abs(inp.moveX) > 0.25 && h.dashTimer <= 0) {
      h.facing = inp.moveX > 0 ? 1 : -1;
    }
    const lockActive = inp.lockHeld && h.grounded && h.dashTimer <= 0;
    h.ducking = h.grounded && inp.down && !inp.lockHeld && h.dashTimer <= 0 && Math.abs(inp.moveX) < 0.35;

    let ax: number = h.facing;
    let ay: number = 0;
    if (inp.up) {
      ax = Math.abs(inp.moveX) > 0.35 ? h.facing : 0;
      ay = -1;
    } else if (inp.down && (lockActive || !h.grounded)) {
      ax = Math.abs(inp.moveX) > 0.35 ? h.facing : 0;
      ay = 1;
    }
    const al = Math.hypot(ax, ay) || 1;
    h.aimX = ax / al;
    h.aimY = ay / al;

    // DASH
    if (inp.dashPressed && h.dashCooldown <= 0 && (h.grounded || !h.dashAirUsed)) {
      h.dashDir = Math.abs(inp.moveX) > 0.25 ? (inp.moveX > 0 ? 1 : -1) : h.facing;
      h.facing = h.dashDir;
      h.dashTimer = DASH_DURATION;
      h.dashCooldown = 0.36;
      if (!h.grounded) h.dashAirUsed = true;
      h.vy = 0;
      h.squashX = 1.32;
      h.squashY = 0.78;
      this.audio.playSfx('dash');
      this.spawnDust(h.x, h.y, 5);
    }

    if (h.dashTimer > 0) {
      h.dashTimer -= dt;
      h.vx = h.dashDir * DASH_SPEED;
      h.vy = 0;
    } else {
      const targetVx = h.ducking || lockActive ? 0 : inp.moveX * RUN_SPEED;
      h.vx += (targetVx - h.vx) * Math.min(1, dt * (h.grounded ? 22 : 13));

      // Ground / Coyote Jump
      if (h.jumpBufferTimer > 0 && h.coyoteTimer > 0) {
        h.vy = JUMP_VY;
        h.grounded = false;
        h.coyoteTimer = 0;
        h.jumpBufferTimer = 0;
        h.squashX = 0.78;
        h.squashY = 1.26;
        this.audio.playSfx('jump');
        this.spawnDust(h.x, h.y, 4);
      } else if (inp.jumpPressed && !h.grounded && h.parryCooldown <= 0) {
        // Double-tap JUMP mid-air = Classic Cuphead Parry Slap! (No separate button!)
        h.parryTimer = PARRY_WINDOW;
        h.parryCooldown = 0.26;
        h.animTime = 0;
        this.audio.playSfx('dash');
      }

      if (!inp.jumpHeld && h.vy < -280) {
        h.vy += GRAVITY * 1.45 * dt;
      }

      h.vy += GRAVITY * dt;
    }

    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.x = Math.max(46, Math.min(WORLD_W - 46, h.x));

    if (h.y >= GROUND_Y) {
      if (!h.grounded && h.vy > 240) {
        h.squashX = 1.24;
        h.squashY = 0.78;
        this.audio.playSfx('land');
        this.spawnDust(h.x, GROUND_Y, 4);
      }
      h.y = GROUND_Y;
      h.vy = 0;
      h.grounded = true;
      h.coyoteTimer = 0.11;
      h.dashAirUsed = false;
    } else {
      h.grounded = false;
    }

    // Crisp tap-shoe footsteps when walking/running!
    if (h.grounded && Math.abs(h.vx) > 130) {
      h.stepTimer -= dt;
      if (h.stepTimer <= 0) {
        h.stepTimer = 0.21;
        this.audio.playSfx('footstep');
        this.spawnDust(h.x - h.facing * 12, GROUND_Y, 1);
      }
    }

    // MID-AIR DOUBLE-JUMP PARRY CHECK (pink projectiles + fallen co-op buddy!)
    if (h.parryTimer > 0) {
      // 1. Check co-op ghost revive!
      for (const other of this.heroes) {
        if (other === h || other.hp > 0 || !other.ghostRevivable) continue;
        const d = Math.hypot(other.x - h.x, other.ghostY - 42 - (h.y - 46));
        if (d < 78) {
          other.hp = 1;
          other.y = other.ghostY;
          other.invulnTimer = 2.0;
          other.ghostRevivable = false;
          other.anim = 'jump_up';
          h.vy = -720;
          h.parryTimer = 0;
          h.dashAirUsed = false;
          this.parries++;
          this.hitstopTimer = 0.12;
          this.shakeMag = 10;
          this.audio.playSfx('parry_revive');
          this.floatingTexts.push({
            x: other.x,
            y: other.y - 70,
            vy: -70,
            text: this.settings.language === 'ru' ? 'СПАСЁН!' : 'REVIVED!',
            color: PARRY_PINK,
            life: 0.9,
            maxLife: 0.9,
            scale: 1.4,
          });
          break;
        }
      }

      // 2. Check pink parryable hazards (forgiving hitbox on ghosts!)
      for (const p of this.enemyProjs) {
        if (!p.parryable || p.parried || (p.telegraph ?? 0) > 0) continue;
        const d = Math.hypot(p.x - h.x, p.y - (h.y - 46));
        if (d < p.radius + (p.kind === 'ghost' ? 76 : 66)) {
          p.parried = true;
          p.life = 0;
          h.vy = -720;
          h.grounded = false;
          h.dashAirUsed = false;
          h.parryTimer = 0;
          h.parryCooldown = 0.1;
          h.invulnTimer = Math.max(h.invulnTimer, 0.25);
          h.cards = Math.min(h.maxCards, h.cards + 1);
          this.parries++;
          this.hitstopTimer = 0.1;
          this.shakeMag = 10;
          this.audio.playSfx('parry');
          this.boss.onParry(bossCtx);
          this.particles.push({
            x: p.x,
            y: p.y,
            vx: 0,
            vy: 0,
            size: 18,
            grow: 260,
            life: 0.3,
            maxLife: 0.3,
            color: PARRY_PINK,
            kind: 'ring',
            rotation: 0,
            spin: 0,
            gravity: 0,
          });
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * 260,
              vy: Math.sin(a) * 260,
              size: 12,
              grow: -12,
              life: 0.38,
              maxLife: 0.38,
              color: i % 2 === 0 ? PARRY_PINK : '#ffe066',
              kind: 'star',
              rotation: a,
              spin: 6,
              gravity: 0,
            });
          }
          this.floatingTexts.push({
            x: p.x,
            y: p.y - 24,
            vy: -70,
            text: this.settings.language === 'ru' ? 'ПАРИР!' : 'PARRY!',
            color: PARRY_PINK,
            life: 0.65,
            maxLife: 0.65,
            scale: 1.25,
          });
          break;
        }
      }
    }

    // EX SUPER (Enhanced by Mausoleum Super Arts!)
    if (inp.exPressed && h.cards >= 1 && h.exTimer <= 0 && this.stageMode !== 'mausoleum') {
      h.cards--;
      h.exTimer = 0.28;
      this.superCount++;
      h.vx -= h.aimX * 180;
      h.vy = Math.min(h.vy, -120);
      this.shakeMag = 9;
      const superArt = this.progress.equippedSuper;
      if (superArt === 'shield') {
        h.invulnTimer = Math.max(h.invulnTimer, 2.5);
        this.audio.playSfx('super_art');
        this.floatingTexts.push({
          x: h.x,
          y: h.y - 84,
          vy: -55,
          text: this.settings.language === 'ru' ? 'ЩИТ!' : 'SHIELD!',
          color: '#7be3ff',
          life: 0.9,
          maxLife: 0.9,
          scale: 1.35,
        });
      } else if (superArt === 'beam') {
        this.audio.playSfx('super_art');
      } else {
        this.audio.playSfx('ex');
      }
      const ang = Math.atan2(h.aimY, h.aimX);
      const isBeam = superArt === 'beam';
      this.bullets.push({
        x: h.x + h.aimX * 42,
        y: h.y - (h.ducking ? 34 : 54) + h.aimY * 26,
        vx: h.aimX * (isBeam ? 1020 : 860),
        vy: h.aimY * (isBeam ? 1020 : 860),
        baseDirX: h.aimX,
        baseSpeed: isBeam ? 1020 : 860,
        radius: isBeam ? 56 : 34,
        damage: isBeam ? 68 : 40,
        life: 1.8,
        maxLife: 1.8,
        isEx: true,
        weapon: this.progress.equippedWeapon,
        angle: ang,
        pierce: isBeam ? 8 : 4,
        hitIds: new Set(),
      });
    }

    // EQUIPPED SHOP WEAPON FIRE (uses Shot-A / Shot-B switch; sound handled sequentially by setShootingSound!)
    if (inp.shootHeld && h.shootTimer <= 0 && h.dashTimer <= 0 && this.stageMode !== 'mausoleum') {
      const wep = this.getActiveWeapon();
      const sx = h.x + h.aimX * 42;
      const sy = h.y - (h.ducking ? 30 : 52) + h.aimY * 30;
      const baseAng = Math.atan2(h.aimY, h.aimX);
      h.muzzleTimer = 0.06;

      if (wep === 'spread') {
        h.shootTimer = 0.2;
        for (let i = -2; i <= 2; i++) {
          const a = baseAng + i * 0.2;
          this.bullets.push({
            x: sx,
            y: sy,
            vx: Math.cos(a) * 900,
            vy: Math.sin(a) * 900,
            baseDirX: Math.cos(a),
            baseSpeed: 900,
            radius: 10,
            damage: 6.4,
            life: 0.36,
            maxLife: 0.36,
            isEx: false,
            weapon: 'spread',
            angle: a,
            pierce: 1,
            hitIds: new Set(),
          });
        }
      } else if (wep === 'chaser') {
        h.shootTimer = 0.145;
        this.audio.playSfx('shoot_chaser');
        const a = baseAng + (Math.random() - 0.5) * 0.3;
        this.bullets.push({
          x: sx,
          y: sy,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620,
          baseDirX: Math.cos(a),
          baseSpeed: 680,
          radius: 10,
          damage: 6.8,
          life: 1.9,
          maxLife: 1.9,
          isEx: false,
          weapon: 'chaser',
          angle: a,
          pierce: 1,
          hitIds: new Set(),
        });
      } else if (wep === 'roundabout') {
        h.shootTimer = 0.19;
        this.audio.playSfx('shoot_roundabout');
        const a = baseAng;
        this.bullets.push({
          x: sx,
          y: sy,
          vx: Math.cos(a) * 820,
          vy: Math.sin(a) * 820,
          baseDirX: Math.cos(a) || h.facing,
          baseSpeed: 820,
          radius: 13,
          damage: 11.5,
          life: 1.7,
          maxLife: 1.7,
          isEx: false,
          weapon: 'roundabout',
          angle: a,
          pierce: 2,
          hitIds: new Set(),
        });
      } else if (wep === 'lobber') {
        h.shootTimer = 0.28;
        this.audio.playSfx('shoot_lobber');
        const dirX = h.aimX !== 0 ? Math.sign(h.aimX) : h.facing;
        const speedX = Math.abs(h.aimX) > 0.2 ? h.aimX * 420 : h.facing * 240;
        this.bullets.push({
          x: sx,
          y: sy,
          vx: speedX,
          vy: h.aimY < -0.5 ? -690 : -490,
          baseDirX: dirX,
          baseSpeed: 420,
          radius: 13,
          damage: 18.5,
          life: 2.3,
          maxLife: 2.3,
          isEx: false,
          weapon: 'lobber',
          angle: baseAng,
          pierce: 1,
          hitIds: new Set(),
        });
      } else {
        h.shootTimer = 0.115;
        this.audio.playSfx('shoot');
        const a = baseAng + (Math.random() - 0.5) * 0.045;
        this.bullets.push({
          x: sx,
          y: sy,
          vx: Math.cos(a) * 1080,
          vy: Math.sin(a) * 1080,
          baseDirX: Math.cos(a),
          baseSpeed: 1080,
          radius: 10,
          damage: 8.6,
          life: 1.25,
          maxLife: 1.25,
          isEx: false,
          weapon: 'peashooter',
          angle: a,
          pierce: 1,
          hitIds: new Set(),
        });
      }
    }

    // Contact damage against boss hitboxes
    if (h.invulnTimer <= 0 && h.dashTimer <= 0 && !this.boss.knockedOut) {
      for (const hb of this.boss.getHitboxes()) {
        if (!hb.contactDamage) continue;
        if (Math.abs(h.x - hb.x) < hb.rx + 14 && Math.abs(h.y - 40 - hb.y) < hb.ry + 24) {
          this.damageHero(h, 1, h.x < hb.x ? -1 : 1);
          break;
        }
      }
    }

    if (h.hurtTimer > 0) h.anim = 'hurt';
    else if (h.exTimer > 0) h.anim = 'ex';
    else if (h.dashTimer > 0) h.anim = 'dash';
    else if (h.parryTimer > 0) h.anim = 'parry';
    else if (!h.grounded) h.anim = h.vy < 0 ? 'jump_up' : 'jump_fall';
    else if (h.ducking) h.anim = 'duck';
    else if (Math.abs(h.vx) > 45) h.anim = 'run';
    else h.anim = 'idle';
  }

  private damageHero(h: HeroEntity, amount: number, knockDir: number): void {
    if (h.invulnTimer > 0 || h.dashTimer > 0 || h.hp <= 0 || this.battlePhase !== 'active') return;
    h.hp = Math.max(0, h.hp - amount);
    h.invulnTimer = 1.65;
    h.hurtTimer = 0.34;
    h.vx = knockDir * 280;
    h.vy = -340;
    h.grounded = false;
    this.hitstopTimer = 0.1;
    this.shakeMag = 14;
    this.audio.playSfx('hurt');

    if (h.hp <= 0) {
      h.anim = 'dead';
      h.ghostY = h.y - 24;
      const anyAlive = this.heroes.some((x) => x.hp > 0);
      if (anyAlive) {
        // Co-op teammate can parry-revive this hero's floating heart ghost!
        h.ghostRevivable = true;
      } else {
        this.battlePhase = 'defeat';
        this.defeatProgress = this.boss.getPhaseProgress();
        const meta = STAGES.find((s) => s.id === this.stageId)!;
        const quotes = meta.defeatQuotes[this.settings.language];
        this.defeatQuote = quotes[Math.floor(Math.random() * quotes.length)];
        this.audio.playSfx('defeat');
        this.audio.stopMusic();

        const nextProg: SaveProgress = {
          ...this.progress,
          totalDeaths: this.progress.totalDeaths + 1,
        };
        this.progress = nextProg;
        this.callbacks.onProgressSave(nextProg);
        this.emitHud();
      }
    }
  }

  private updateBullets(dt: number, bossCtx: BossContext): void {
    const hitboxes = this.boss.getHitboxes();
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];

      // Special Chaser homing steering
      if (b.weapon === 'chaser' && !b.isEx && hitboxes.length > 0) {
        let best = hitboxes[0];
        let bestD = Infinity;
        for (const hb of hitboxes) {
          const d = Math.hypot(hb.x - b.x, hb.y - b.y);
          if (d < bestD) {
            bestD = d;
            best = hb;
          }
        }
        const desired = Math.atan2(best.y - b.y, best.x - b.x);
        const cur = Math.atan2(b.vy, b.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const nextAng = cur + diff * Math.min(1, dt * 8.5);
        b.vx = Math.cos(nextAng) * b.baseSpeed;
        b.vy = Math.sin(nextAng) * b.baseSpeed;
        b.angle = nextAng;
      }

      // Special Roundabout boomerang reverse curve!
      if (b.weapon === 'roundabout' && !b.isEx) {
        b.vx -= Math.sign(b.baseDirX || 1) * 1650 * dt;
        b.angle = Math.atan2(b.vy, b.vx);
      }

      // Special Lobber heavy gravity & ground bounce!
      if (b.weapon === 'lobber' && !b.isEx) {
        b.vy += 1480 * dt;
        if (b.y + b.radius > GROUND_Y && b.vy > 0) {
          b.y = GROUND_Y - b.radius;
          b.vy = -Math.max(460, Math.abs(b.vy) * 0.78);
          this.spawnDust(b.x, GROUND_Y, 3);
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -120 || b.x > WORLD_W + 120 || b.y < -120 || b.y > WORLD_H + 120) {
        this.bullets.splice(i, 1);
        continue;
      }

      let consumed = false;

      for (const p of this.enemyProjs) {
        if (p.hp === undefined || b.hitIds.has(p.id)) continue;
        if (Math.hypot(b.x - p.x, b.y - p.y) < p.radius + b.radius + 6) {
          p.hp -= b.damage;
          p.hitFlash = 0.08;
          b.hitIds.add(p.id);
          b.pierce--;
          this.chargeCard(this.getLivingHero(), b.isEx ? 0 : 0.04);
          if (p.hp <= 0) {
            p.life = 0;
            this.boss.score += 100;
            this.audio.playSfx('duck_hit');
            this.spawnDust(p.x, p.y, 6);
          }
          if (b.pierce <= 0) {
            consumed = true;
            break;
          }
        }
      }

      if (!consumed) {
        for (const hb of hitboxes) {
          if (Math.abs(b.x - hb.x) < hb.rx + b.radius && Math.abs(b.y - hb.y) < hb.ry + b.radius) {
            const didHit = this.boss.onHit(b.damage, b.x, b.y, bossCtx);
            if (didHit) {
              if (this.onlineRole === 'guest' && this.onOnlineDamage) {
                this.onOnlineDamage(b.damage);
              }
              this.audio.playSfx('hit');
              if (!b.isEx) this.chargeCard(this.getLivingHero(), 0.038);
              b.pierce--;
              if (b.pierce <= 0) {
                consumed = true;
                break;
              }
            }
          }
        }
      }

      if (consumed) this.bullets.splice(i, 1);
    }
  }

  private chargeCard(h: HeroEntity, amount: number): void {
    if (h.cards >= h.maxCards) {
      h.cardMeter = 1;
      return;
    }
    h.cardMeter += amount;
    if (h.cardMeter >= 1) {
      h.cardMeter -= 1;
      h.cards = Math.min(h.maxCards, h.cards + 1);
      this.audio.playSfx('velvet_chime');
    }
  }

  private updateEnemyProjectiles(dt: number): void {
    for (let i = this.enemyProjs.length - 1; i >= 0; i--) {
      const p = this.enemyProjs[i];
      p.life -= dt;
      if ((p.hitFlash ?? 0) > 0) p.hitFlash = (p.hitFlash ?? 0) - dt;
      if ((p.telegraph ?? 0) > 0) {
        p.telegraph = (p.telegraph ?? 0) - dt;
        if (p.telegraph <= 0) {
          this.shakeMag = Math.max(this.shakeMag, 8);
          if (p.kind === 'lightning_bolt') this.audio.playSfx('barnacle_cannon');
          else this.audio.playSfx('velvet_chime');
        }
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.angle += p.spin * dt;

        if (p.kind === 'tea_bag' || p.kind === 'mask_orb' || p.kind === 'jellyfish') {
          p.y += Math.sin(this.totalTime * 4.5 + p.wobblePhase) * 65 * dt;
        }
        if (p.kind === 'note') {
          p.y += Math.sin(this.totalTime * 6 + p.wobblePhase) * 90 * dt;
        }

        if (p.bounce && p.y + p.radius >= GROUND_Y) {
          p.y = GROUND_Y - p.radius;
          if (p.bounceCount > 0) {
            p.vy = -Math.max(360, Math.abs(p.vy) * 0.84);
            p.bounceCount--;
          } else {
            p.vy = 0;
          }
        }
      }

      if (p.life <= 0 || p.x < -160 || p.x > WORLD_W + 240 || p.y > WORLD_H + 140) {
        this.enemyProjs.splice(i, 1);
        continue;
      }

      // Mausoleum ghosts aim at the central Golden Chalice Urn — they don't hurt the player directly!
      if (p.kind === 'ghost' && !p.parried && this.boss instanceof MausoleumCrypt) {
        const dUrn = Math.hypot(p.x - WORLD_W * 0.5, p.y - (GROUND_Y - 62));
        if (dUrn < 46) {
          p.life = 0;
          this.audio.playSfx('ghost_hit');
          this.shakeMag = Math.max(this.shakeMag, 12);
          const deadUrn = this.boss.damageUrn();
          if (deadUrn) {
            this.battlePhase = 'defeat';
            this.defeatProgress = this.boss.getPhaseProgress();
            const meta = STAGES.find((s) => s.id === this.stageId)!;
            const quotes = meta.defeatQuotes[this.settings.language];
            this.defeatQuote = quotes[Math.floor(Math.random() * quotes.length)];
            this.audio.playSfx('defeat');
            this.audio.stopMusic();
            const nextProg: SaveProgress = {
              ...this.progress,
              totalDeaths: this.progress.totalDeaths + 1,
            };
            this.progress = nextProg;
            this.callbacks.onProgressSave(nextProg);
            this.emitHud();
          }
          continue;
        }
      }

      if (p.damage > 0 && p.kind !== 'ghost' && (p.telegraph ?? 0) <= 0 && !p.parried) {
        for (const h of this.heroes) {
          if (h.hp <= 0 || h.invulnTimer > 0 || h.dashTimer > 0) continue;
          const hCenterY = h.y - (h.ducking ? 26 : 44);
          const hRadius = h.ducking ? 16 : 19;
          if (p.kind === 'spotlight_beam' || p.kind === 'lightning_bolt') {
            const hw = (p.width ?? 60) * 0.44;
            if (Math.abs(h.x - p.x) < hw + hRadius) {
              this.damageHero(h, p.damage, h.x < p.x ? -1 : 1);
            }
          } else if (Math.hypot(h.x - p.x, hCenterY - p.y) < p.radius * 0.84 + hRadius) {
            this.damageHero(h, p.damage, h.x < p.x ? -1 : 1);
            if (!p.bounce && p.kind !== 'shockwave' && p.kind !== 'tide_wave') {
              p.life = 0;
              break;
            }
          }
        }
      }
    }
  }

  private updateParticlesAndTexts(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.size += p.grow * dt;
      p.rotation += p.spin * dt;
      if (p.life <= 0 || p.size <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y - 4,
        vx: (Math.random() - 0.5) * 90,
        vy: -25 - Math.random() * 55,
        size: 8 + Math.random() * 6,
        grow: 12,
        life: 0.34,
        maxLife: 0.34,
        color: CREAM,
        kind: 'puff',
        rotation: 0,
        spin: 0,
        gravity: -20,
      });
    }
  }

  private finishVictory(): void {
    this.battlePhase = 'victory';
    this.audio.stopMusic();
    this.audio.playSfx('victory');

    const bestHp = Math.max(...this.heroes.map((h) => h.hp));
    const maxHp = this.heroes[0].maxHp;

    // Exact Cuphead-style Grade Formula:
    // Time <= 2:00 + 3 HP + 3 Parries + 6 Supers -> A+ on Regular, S on Expert!
    const timeOk = this.elapsed <= 125;
    const hpOk = bestHp >= Math.min(3, maxHp);
    const parryOk = this.parries >= 3;
    const superOk = this.superCount >= 6;
    const skillOk = this.difficulty !== 'simple';

    let scorePts = 0;
    if (timeOk) scorePts += 2;
    if (hpOk) scorePts += 2;
    if (parryOk) scorePts += 2;
    if (superOk) scorePts += 2;
    if (this.superCount >= 3 && !superOk) scorePts += 1;

    let rank: RankGrade = 'C';
    if (this.difficulty === 'expert') {
      if (scorePts >= 7 || (timeOk && hpOk && parryOk)) rank = 'S';
      else if (scorePts >= 6) rank = 'A+';
      else if (scorePts >= 5) rank = 'A';
      else if (scorePts >= 4) rank = 'A-';
      else if (scorePts >= 2) rank = 'B+';
      else rank = 'B';
    } else if (this.difficulty === 'regular') {
      if (scorePts >= 7) rank = 'A+';
      else if (scorePts >= 6) rank = 'A';
      else if (scorePts >= 5) rank = 'A-';
      else if (scorePts >= 3) rank = 'B+';
      else if (scorePts >= 2) rank = 'B';
      else rank = 'C';
    } else {
      // Simple difficulty caps at B+
      if (scorePts >= 5) rank = 'B+';
      else if (scorePts >= 3) rank = 'B';
      else rank = 'C';
    }

    this.bonusFlags = { time: timeOk, hp: hpOk, parry: parryOk, skill: skillOk };
    this.lastRank = rank;

    const prev = this.progress.stages[this.stageId];
    const newBest = !prev?.cleared || isBetterRank(rank, prev.bestRank);
    this.isNewBest = newBest;

    // Reward Coins! (First clear bonus + high-rank bonus + Run&Gun collected coins!)
    const runBonus = this.boss instanceof RunAndGunStage ? this.boss.coinsCollected : 0;
    const coins =
      this.stageMode === 'gallery'
        ? 2 + (rank === 'A+' || rank === 'S' ? 2 : rank === 'A' || rank === 'A-' ? 1 : 0)
        : this.stageMode === 'rungun'
        ? runBonus + (prev?.cleared ? 1 : 2)
        : (prev?.cleared ? 2 : 4) + (rank === 'S' ? 2 : rank === 'A+' || rank === 'A' ? 1 : 0);
    this.coinsEarned = coins;

    const meta = STAGES.find((s) => s.id === this.stageId)!;
    let nextUnlockedSupers: SuperArtId[] = [...this.progress.unlockedSupers];
    let nextEquippedSuper: SuperArtId = this.progress.equippedSuper;
    if (meta.superReward && meta.superReward !== 'none') {
      if (!nextUnlockedSupers.includes(meta.superReward)) {
        nextUnlockedSupers = [...nextUnlockedSupers, meta.superReward];
        this.unlockedSuperName =
          meta.superReward === 'beam'
            ? this.settings.language === 'ru'
              ? 'СУПЕР-ЛУЧ!'
              : 'SUPER BEAM!'
            : this.settings.language === 'ru'
            ? 'СУПЕР-ЩИТ!'
            : 'SUPER SHIELD!';
      }
      if (nextEquippedSuper === 'none') {
        nextEquippedSuper = meta.superReward;
      }
    }

    const nextStage = {
      cleared: true,
      bestRank: newBest ? rank : prev.bestRank,
      bestTime: prev.bestTime ? Math.min(prev.bestTime, this.elapsed) : this.elapsed,
      bestScore: Math.max(prev.bestScore ?? 0, this.boss.score),
      difficulties: {
        ...prev.difficulties,
        [this.difficulty]: true,
      },
      bestHpLeft: Math.max(prev.bestHpLeft ?? 0, bestHp),
      maxParries: Math.max(prev.maxParries ?? 0, this.parries),
      noHit: Boolean(prev.noHit || bestHp >= maxHp),
    };

    const nextStages = {
      ...this.progress.stages,
      [this.stageId]: nextStage,
    };

    const contracts = (['kettleton', 'velvet', 'barnacle', 'ringmaster', 'clockmaster'] as StageId[]).filter(
      (id) => nextStages[id].cleared
    ).length;

    const nextProgress: SaveProgress = {
      ...this.progress,
      stages: nextStages,
      totalParries: this.progress.totalParries + this.parries,
      totalKnockouts: this.progress.totalKnockouts + (this.stageMode === 'boss' ? 1 : 0),
      contracts,
      coins: this.progress.coins + coins,
      unlockedSupers: nextUnlockedSupers,
      equippedSuper: nextEquippedSuper,
    };
    this.progress = nextProgress;
    this.callbacks.onProgressSave(nextProgress);
    this.emitHud();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const scaleX = w / WORLD_W;
    const scaleY = h / WORLD_H;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    if (this.shakeMag > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * this.shakeMag * 1.4,
        (Math.random() - 0.5) * this.shakeMag * 1.4
      );
    }

    const bgImg = getImage(ASSET_PATHS.arenas[this.stageId]);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, WORLD_W, WORLD_H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      grad.addColorStop(0, '#4d3a2c');
      grad.addColorStop(0.75, '#785a3d');
      grad.addColorStop(1, '#3d2c20');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    ctx.fillStyle = 'rgba(29, 20, 16, 0.14)';
    ctx.fillRect(0, GROUND_Y, WORLD_W, 4);

    // Classic golden spinning starburst rays during KNOCKOUT!
    if (this.battlePhase === 'knockout') {
      ctx.save();
      ctx.translate(WORLD_W * 0.5, WORLD_H * 0.48);
      ctx.rotate(this.totalTime * 1.4);
      const rays = 14;
      for (let i = 0; i < rays; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 102, 0.24)' : 'rgba(255, 248, 220, 0.08)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const a1 = (i / rays) * Math.PI * 2;
        const a2 = ((i + 0.5) / rays) * Math.PI * 2;
        ctx.lineTo(Math.cos(a1) * 900, Math.sin(a1) * 900);
        ctx.lineTo(Math.cos(a2) * 900, Math.sin(a2) * 900);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    const frameIndex = Math.floor(this.totalTime * 12);
    this.boss.draw(ctx, frameIndex, this.totalTime);

    const smokeCharm = this.progress.equippedCharm === 'smoke';
    for (const hero of this.heroes) {
      if (hero.anim !== 'dead') {
        drawGroundShadow(ctx, hero.x, GROUND_Y, GROUND_Y - hero.y, 32);
      }
      drawHero(ctx, hero, frameIndex, this.totalTime, smokeCharm);
    }

    for (const b of this.bullets) {
      drawPlayerBullet(ctx, b, this.totalTime);
    }

    for (const p of this.enemyProjs) {
      drawEnemyProjectile(ctx, p, this.totalTime);
    }

    for (const pt of this.particles) {
      drawParticle(ctx, pt);
    }

    ctx.save();
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      const a = Math.max(0, Math.min(1, ft.life / ft.maxLife + 0.2));
      ctx.globalAlpha = a;
      ctx.font = `900 ${Math.round(28 * ft.scale)}px "Yeseva One", serif`;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();

    // Bright knockout camera flash!
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 248, 224, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    this.film.draw(ctx, WORLD_W, WORLD_H, this.totalTime, this.settings.filmGrain, this.iris);
    ctx.restore();
  }

  private emitHud(): void {
    const meta = STAGES.find((s) => s.id === this.stageId)!;
    const p1 = this.heroes[0];
    const p2 = this.heroes[1];
    this.callbacks.onHudUpdate({
      screen: 'playing',
      stageId: this.stageId,
      stageMode: this.stageMode,
      difficulty: this.difficulty,
      battlePhase: this.battlePhase,
      coopEnabled: this.settings.coopEnabled,
      hp: p1?.hp ?? 0,
      maxHp: p1?.maxHp ?? 4,
      cards: p1?.cards ?? 0,
      maxCards: p1?.maxCards ?? 5,
      cardMeter: p1?.cardMeter ?? 0,
      p2Hp: p2?.hp,
      p2MaxHp: p2?.maxHp,
      p2Cards: p2?.cards,
      p2CardMeter: p2?.cardMeter,
      p2Dead: p2 ? p2.hp <= 0 : false,
      p1Dead: p1 ? p1.hp <= 0 : false,
      equippedWeapon: this.progress.equippedWeapon,
      bossHpRatio: this.boss ? this.boss.hp / this.boss.maxHp : 1,
      bossPhase: this.boss?.phase ?? 1,
      bossMaxPhases: meta.phases,
      bossName: meta.name[this.settings.language],
      bossSubtitle: meta.subtitle[this.settings.language],
      elapsed: this.elapsed,
      parries: this.parries,
      superCount: this.superCount,
      score: this.boss?.score ?? 0,
      combo: this.boss?.combo ?? 0,
      targetGoal: this.boss?.maxHp ?? 100,
      phaseMarkers: this.boss?.phaseMarkers ?? [0.66, 0.33],
      introBannerText: this.introBanner,
      rank: this.lastRank,
      deathQuote: this.defeatQuote,
      isNewBest: this.isNewBest,
      coinsEarned: this.coinsEarned,
      totalCoins: this.progress.coins,
      unlockedSuperName: this.unlockedSuperName,
      timeBonus: this.bonusFlags.time,
      hpBonus: this.bonusFlags.hp,
      parryBonus: this.bonusFlags.parry,
      skillBonus: this.bonusFlags.skill,
      defeatProgress: this.defeatProgress,
    });
  }
}
