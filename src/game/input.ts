import { InputState } from './types';

// Canonical Cuphead Keyboard & Gamepad Bindings (All devices supported!)
// PC Default (Cuphead canonical):
//   Move: Arrow Keys (also WASD in solo!)
//   Jump / Double-tap Parry: Z (also Space)
//   Shoot: X (also F)
//   Dash: Left Shift
//   EX / Super: V (also E)
//   Lock Aim: C
//   Switch Shot (Shot-A <-> Shot-B): Tab
//   Pause: Escape / P
// Gamepad (Xbox / PlayStation / Generic — Cuphead canonical):
//   Move: Left Stick / D-Pad
//   Jump / Parry: A / Cross (0)
//   Shoot: X / Square (2) or RT / R2 (7)
//   Dash: Y / Triangle (3) or RB / R1 (5)
//   EX / Super: B / Circle (1)
//   Switch Shot: LB / L1 (4)
//   Lock Aim: LT / L2 (6)
//   Pause: Start / Options (9)
// Local 2P Co-op: P1 uses WASD + Space/F/ShiftLeft/E/Q/Tab, P2 uses Arrows + Z/X/ShiftRight/V/C/Slash

export class InputManager {
  private keys = new Set<string>();
  private justPressed = new Set<string>();
  private prevGp = new Map<string, boolean>();
  private touchMove = { x: 0, y: 0 };
  private touchJumpHeld = false;
  private touchShootHeld = false;
  private touchLockHeld = false;
  private touchJumpQueued = false;
  private touchDashQueued = false;
  private touchExQueued = false;
  private touchSwitchQueued = false;

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.justPressed.clear();
    this.touchShootHeld = false;
    this.touchJumpHeld = false;
    this.touchLockHeld = false;
  };

  setTouchMove(x: number, y: number): void {
    this.touchMove.x = Math.max(-1, Math.min(1, x));
    this.touchMove.y = Math.max(-1, Math.min(1, y));
  }

  setTouchJump(down: boolean): void {
    if (down && !this.touchJumpHeld) this.touchJumpQueued = true;
    this.touchJumpHeld = down;
  }

  setTouchShoot(down: boolean): void {
    this.touchShootHeld = down;
  }

  setTouchLock(down: boolean): void {
    this.touchLockHeld = down;
  }

  triggerTouchDash(): void {
    this.touchDashQueued = true;
  }

  triggerTouchEx(): void {
    this.touchExQueued = true;
  }

  triggerTouchSwitch(): void {
    this.touchSwitchQueued = true;
  }

  private readGamepad(idx: number) {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = gps && gps[idx];
    if (!gp) {
      return {
        x: 0,
        y: 0,
        jumpHeld: false,
        jumpPressed: false,
        shootHeld: false,
        dashPressed: false,
        exPressed: false,
        lockHeld: false,
        switchPressed: false,
        pausePressed: false,
      };
    }
    const dead = 0.22;
    let x = Math.abs(gp.axes[0] ?? 0) > dead ? gp.axes[0] : 0;
    let y = Math.abs(gp.axes[1] ?? 0) > dead ? gp.axes[1] : 0;
    if (gp.buttons[14]?.pressed) x = -1;
    if (gp.buttons[15]?.pressed) x = 1;
    if (gp.buttons[12]?.pressed) y = -1;
    if (gp.buttons[13]?.pressed) y = 1;

    const btn = (b: number) => !!gp.buttons[b]?.pressed;
    const edge = (b: number) => {
      const k = `${idx}:${b}`;
      const cur = btn(b);
      const prev = !!this.prevGp.get(k);
      this.prevGp.set(k, cur);
      return cur && !prev;
    };

    return {
      x,
      y,
      jumpHeld: btn(0), // A / Cross
      jumpPressed: edge(0),
      shootHeld: btn(2) || btn(7), // X / Square or RT / R2
      dashPressed: edge(3) || edge(5), // Y / Triangle or RB / R1
      exPressed: edge(1), // B / Circle
      lockHeld: btn(6), // LT / L2 (Cuphead canonical lock aim!)
      switchPressed: edge(4), // LB / L1 (Cuphead canonical weapon switch!)
      pausePressed: edge(9), // Start / Options
    };
  }

  pollBoth(autoFire: boolean, coopEnabled: boolean): { p1: InputState; p2: InputState; pausePressed: boolean } {
    const gp1 = this.readGamepad(0);
    const gp2 = this.readGamepad(1);

    // ── PLAYER 1 (Cuphead default Arrows+Z/X/Shift/V/C/Tab + WASD in Solo) ──
    let p1x = 0;
    let p1y = 0;
    if (this.keys.has('KeyA') || (!coopEnabled && this.keys.has('ArrowLeft'))) p1x -= 1;
    if (this.keys.has('KeyD') || (!coopEnabled && this.keys.has('ArrowRight'))) p1x += 1;
    if (this.keys.has('KeyW') || (!coopEnabled && this.keys.has('ArrowUp'))) p1y -= 1;
    if (this.keys.has('KeyS') || (!coopEnabled && this.keys.has('ArrowDown'))) p1y += 1;

    const mx1 = Math.max(-1, Math.min(1, p1x + gp1.x + this.touchMove.x));
    const my1 = Math.max(-1, Math.min(1, p1y + gp1.y + this.touchMove.y));

    const p1JumpHeld =
      this.keys.has('Space') ||
      (!coopEnabled && this.keys.has('KeyZ')) ||
      gp1.jumpHeld ||
      this.touchJumpHeld;
    const p1JumpPressed =
      this.justPressed.has('Space') ||
      (!coopEnabled && this.justPressed.has('KeyZ')) ||
      gp1.jumpPressed ||
      this.touchJumpQueued;

    const p1ShootHeld =
      autoFire ||
      this.keys.has('KeyF') ||
      (!coopEnabled && this.keys.has('KeyX')) ||
      gp1.shootHeld ||
      this.touchShootHeld;

    const p1DashPressed =
      this.justPressed.has('ShiftLeft') ||
      (!coopEnabled && this.justPressed.has('ShiftRight')) ||
      gp1.dashPressed ||
      this.touchDashQueued;

    const p1ExPressed =
      this.justPressed.has('KeyE') ||
      (!coopEnabled && this.justPressed.has('KeyV')) ||
      gp1.exPressed ||
      this.touchExQueued;

    const p1LockHeld =
      (!coopEnabled && this.keys.has('KeyC')) ||
      this.keys.has('KeyQ') ||
      gp1.lockHeld ||
      this.touchLockHeld;

    const p1SwitchPressed =
      this.justPressed.has('Tab') ||
      gp1.switchPressed ||
      this.touchSwitchQueued;

    // ── PLAYER 2 (LOCAL 2P CO-OP — Cuphead classic right-hand cluster) ──
    let p2x = 0;
    let p2y = 0;
    if (this.keys.has('ArrowLeft')) p2x -= 1;
    if (this.keys.has('ArrowRight')) p2x += 1;
    if (this.keys.has('ArrowUp')) p2y -= 1;
    if (this.keys.has('ArrowDown')) p2y += 1;

    const mx2 = Math.max(-1, Math.min(1, p2x + gp2.x));
    const my2 = Math.max(-1, Math.min(1, p2y + gp2.y));

    const p2: InputState = {
      left: mx2 < -0.25,
      right: mx2 > 0.25,
      up: my2 < -0.38,
      down: my2 > 0.45,
      moveX: mx2,
      moveY: my2,
      jumpHeld: this.keys.has('KeyZ') || this.keys.has('KeyK') || this.keys.has('Enter') || gp2.jumpHeld,
      jumpPressed: this.justPressed.has('KeyZ') || this.justPressed.has('KeyK') || this.justPressed.has('Enter') || gp2.jumpPressed,
      shootHeld: autoFire || this.keys.has('KeyX') || this.keys.has('KeyJ') || gp2.shootHeld,
      dashPressed: this.justPressed.has('ShiftRight') || this.justPressed.has('Slash') || gp2.dashPressed,
      exPressed: this.justPressed.has('KeyV') || this.justPressed.has('KeyO') || gp2.exPressed,
      lockHeld: this.keys.has('KeyC') || gp2.lockHeld,
      switchWeaponPressed: gp2.switchPressed,
      pausePressed: false,
    };

    const pausePressed =
      this.justPressed.has('Escape') ||
      this.justPressed.has('KeyP') ||
      gp1.pausePressed ||
      gp2.pausePressed;

    const p1: InputState = {
      left: mx1 < -0.25,
      right: mx1 > 0.25,
      up: my1 < -0.38,
      down: my1 > 0.45,
      moveX: mx1,
      moveY: my1,
      jumpHeld: p1JumpHeld,
      jumpPressed: p1JumpPressed,
      shootHeld: p1ShootHeld,
      dashPressed: p1DashPressed,
      exPressed: p1ExPressed,
      lockHeld: p1LockHeld,
      switchWeaponPressed: p1SwitchPressed,
      pausePressed,
    };

    this.justPressed.clear();
    this.touchJumpQueued = false;
    this.touchDashQueued = false;
    this.touchExQueued = false;
    this.touchSwitchQueued = false;

    return { p1, p2, pausePressed };
  }
}
