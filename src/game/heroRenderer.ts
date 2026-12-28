import { HeroEntity } from './types';
import {
  CREAM,
  INK,
  PARRY_PINK,
  boil,
  drawComicStar,
  drawGlove,
  drawParryHalo,
  drawPieEye,
  drawRubberLimb,
} from './drawUtils';

// Player 1: Pip the Inkwell Kid (Cobalt ink, Crimson shorts)
// Player 2: Milo the Ink-Pot (Emerald ink, Amber-Gold shorts)

export function drawHero(
  ctx: CanvasRenderingContext2D,
  hero: HeroEntity,
  frame: number,
  time: number,
  smokeCharm = false
): void {
  const isP2 = hero.playerIndex === 2;
  const inkFill = isP2 ? '#218c66' : '#2c68b8';
  const inkCrest = isP2 ? '#4ad49f' : '#5394e6';
  const shortsFill = isP2 ? '#d9982b' : '#c73a32';
  const shoeFill = isP2 ? '#3e78a8' : '#e3a52d';
  const nibFill = isP2 ? '#d9e3f0' : '#e8b33b';

  if (hero.invulnTimer > 0 && hero.anim !== 'dead' && Math.floor(time * 22) % 2 === 0) {
    return;
  }

  if (hero.anim === 'dead') {
    drawHeroGhost(ctx, hero.x, hero.ghostY, frame, time, hero.ghostRevivable);
    return;
  }

  // Smoke Bomb Charm makes player vanish into an inked smoke dash cloud!
  if (hero.anim === 'dash' && smokeCharm) {
    ctx.save();
    ctx.translate(hero.x, hero.y - 44);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#32263d' : '#6c518a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(
        (i - 1.5) * 14 + Math.sin(time * 28 + i) * 6,
        Math.cos(time * 22 + i) * 10,
        18 - i * 2,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(hero.x, hero.y);

  // Dash ink-smear motion streaks
  if (hero.anim === 'dash') {
    ctx.save();
    ctx.scale(hero.dashDir, 1);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 === 0 ? CREAM : inkFill;
      ctx.lineWidth = 4 - i * 0.6;
      ctx.globalAlpha = 0.72 - i * 0.14;
      ctx.beginPath();
      ctx.moveTo(-26 - i * 18, -58 + i * 14);
      ctx.lineTo(-92 - i * 24, -58 + i * 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.scale(hero.facing * hero.squashX, hero.squashY);

  const wobbleX = boil(11 + hero.playerIndex * 7, frame, 1.0);
  const wobbleY = boil(23 + hero.playerIndex * 5, frame, 0.9);
  const runCycle = Math.floor(hero.animTime * 12) % 8;
  const runAngle = (runCycle / 8) * Math.PI * 2;
  const idleBob = hero.anim === 'idle' ? Math.sin(Math.floor(hero.animTime * 6) * 0.9) * 3.5 : 0;
  const runBob = hero.anim === 'run' ? Math.abs(Math.sin(runAngle)) * -8 : 0;
  const duckDrop = hero.ducking ? 20 : 0;

  if (hero.parryTimer > 0) {
    ctx.save();
    ctx.translate(0, -44 + duckDrop);
    ctx.rotate(time * 24);
    drawComicStar(ctx, 0, 0, 48, 26, 6, 0, 'rgba(255, 84, 167, 0.45)', PARRY_PINK, 3.2);
    ctx.restore();
  }

  const isParrySpin = hero.anim === 'parry';
  if (isParrySpin) {
    ctx.save();
    ctx.translate(0, -42);
    ctx.rotate(hero.animTime * 28);
    ctx.translate(0, 42);
  }

  const lean =
    hero.anim === 'dash'
      ? 0.42
      : hero.anim === 'run'
      ? 0.16
      : hero.anim === 'hurt'
      ? -0.28
      : hero.anim === 'ex'
      ? -0.2
      : 0;
  ctx.rotate(lean);

  const hipY = -28 + idleBob + runBob + duckDrop;
  const torsoTopY = -50 + idleBob + runBob + duckDrop * 1.08;
  const headY = -75 + idleBob + runBob + duckDrop * 1.1;

  // LEGS & TAP SHOES
  const drawLeg = (side: -1 | 1, phaseOffset: number) => {
    let footX = side * 12;
    let footY = -4;
    let kneeX = side * 16;
    let kneeY = -16;

    if (hero.anim === 'run') {
      const a = runAngle + phaseOffset;
      footX = Math.sin(a) * 24;
      footY = -6 - Math.max(0, Math.cos(a)) * 18;
      kneeX = footX * 0.5 + side * 6;
      kneeY = hipY * 0.5 + footY * 0.5;
    } else if (hero.anim === 'jump_up' || hero.anim === 'parry') {
      footX = side * 14 + (side > 0 ? 4 : -6);
      footY = side > 0 ? -12 : -4;
      kneeX = side * 18;
      kneeY = -22;
    } else if (hero.anim === 'jump_fall') {
      footX = side * 15;
      footY = side > 0 ? 0 : -8;
      kneeX = side * 12;
      kneeY = -18;
    } else if (hero.anim === 'dash') {
      footX = side > 0 ? -24 : -34;
      footY = side > 0 ? -16 : -26;
      kneeX = -12;
      kneeY = -28;
    } else if (hero.ducking) {
      footX = side * 18;
      footY = -4;
      kneeX = side * 26;
      kneeY = -16;
    }

    drawRubberLimb(ctx, side * 7, hipY + 4, kneeX, kneeY, footX, footY - 4, 6.2, INK);

    ctx.save();
    ctx.translate(footX + 5, footY);
    const shoeTilt = hero.anim === 'run' ? Math.sin(runAngle + phaseOffset) * 0.35 : 0;
    ctx.rotate(shoeTilt);
    ctx.fillStyle = shoeFill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(2, -3, 12.5, 7.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.ellipse(5, -6, 4.5, 2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawLeg(-1, Math.PI);
  drawLeg(1, 0);

  // BACK ARM
  const backArmX = hero.anim === 'run' ? -Math.sin(runAngle) * 18 - 10 : -20;
  const backArmY = torsoTopY + 12 + (hero.anim === 'run' ? Math.cos(runAngle) * 8 : 6);
  drawRubberLimb(ctx, -10, torsoTopY + 4, -18, torsoTopY + 14, backArmX, backArmY, 5.5, INK);
  drawGlove(ctx, backArmX, backArmY, 0.85, hero.anim === 'victory' ? -1.4 : 2.6, false);

  // TORSO & SHORTS
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(wobbleX * 0.3, (hipY + torsoTopY) * 0.5 + 2, 16, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = shortsFill;
  ctx.beginPath();
  ctx.roundRect(-16 + wobbleX * 0.3, hipY - 8, 32, 16, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.arc(-6, hipY - 2, 3.2, 0, Math.PI * 2);
  ctx.arc(7, hipY - 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isP2 ? '#c73a32' : '#e6c260';
  ctx.beginPath();
  ctx.moveTo(0, torsoTopY + 2);
  ctx.lineTo(-9, torsoTopY - 3);
  ctx.lineTo(-9, torsoTopY + 7);
  ctx.closePath();
  ctx.moveTo(0, torsoTopY + 2);
  ctx.lineTo(9, torsoTopY - 3);
  ctx.lineTo(9, torsoTopY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // HEAD
  ctx.save();
  ctx.translate(wobbleX * 0.4, headY + wobbleY * 0.4);
  if (hero.anim === 'hurt') ctx.rotate(-0.22);
  if (hero.anim === 'victory') ctx.rotate(Math.sin(time * 8 + hero.playerIndex) * 0.12);

  // Fountain pen nib crest
  ctx.save();
  ctx.translate(-3, -24);
  ctx.rotate(-0.28 + Math.sin(time * 8) * 0.08 + (hero.anim === 'run' ? -0.2 : 0));
  ctx.fillStyle = nibFill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(10, -4, 7, 6);
  ctx.lineTo(-7, 6);
  ctx.quadraticCurveTo(-10, -4, 0, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, -4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = isP2 ? '#6f8f82' : '#b98836';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-13, -25, 26, 8, 3);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fillStyle = '#dceef9';
  ctx.fill();
  ctx.clip();

  const slosh = Math.max(-0.45, Math.min(0.45, -hero.vx * 0.0012)) + Math.sin(time * 7 + hero.playerIndex) * 0.08;
  ctx.save();
  ctx.rotate(slosh);
  ctx.fillStyle = inkFill;
  ctx.fillRect(-34, -8, 68, 42);
  ctx.fillStyle = inkCrest;
  ctx.beginPath();
  ctx.ellipse(0, -8, 30, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-10, -10, 6.5, 3.2, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = isP2 ? '#b82e24' : '#1e2736';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(17, 1, 5.5, 4.2, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const isBlinking = hero.blinkTimer > 0 && hero.blinkTimer < 0.12 && hero.anim === 'idle';
  if (hero.anim === 'hurt') {
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 3.2;
    [-3, 10].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 4.5, -8.5);
      ctx.lineTo(ex + 4.5, 0.5);
      ctx.moveTo(ex + 4.5, -8.5);
      ctx.lineTo(ex - 4.5, 0.5);
      ctx.stroke();
    });
  } else {
    const angry = hero.shootTimer > 0 || hero.anim === 'ex' ? 0.65 : 0;
    const px = hero.aimX * hero.facing * 0.45;
    const py = hero.aimY * 0.45;
    drawPieEye(ctx, -2, -4, 7.2, 9.8, px, py, 1, angry, isBlinking);
    drawPieEye(ctx, 10, -4, 7.2, 9.8, px, py, 1, angry, isBlinking);
  }

  if (hero.anim === 'hurt') {
    ctx.fillStyle = '#e04f4f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(6, 12, 7.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hero.anim === 'ex' || hero.shootTimer > 0.04) {
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(6, 10, 6.5, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hero.anim === 'victory') {
    ctx.fillStyle = '#f28b82';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(5, 8, 9, 0.1, Math.PI - 0.1, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(5, 9, 7, 0.18, Math.PI * 0.78);
    ctx.stroke();
  }

  ctx.restore();

  // FRONT FINGER-GUN ARM
  const localAimX = hero.aimX * hero.facing;
  const localAimY = hero.aimY;
  const aimAngle = Math.atan2(localAimY, localAimX);
  const armLen = hero.anim === 'ex' ? 36 : hero.muzzleTimer > 0 ? 27 : 29;
  const shX = 6;
  const shY = torsoTopY + 5;
  const handX = shX + Math.cos(aimAngle) * armLen;
  const handY = shY + Math.sin(aimAngle) * armLen;

  drawRubberLimb(
    ctx,
    shX,
    shY,
    (shX + handX) * 0.5 - Math.sin(aimAngle) * 4,
    (shY + handY) * 0.5 + Math.cos(aimAngle) * 4,
    handX,
    handY,
    5.8,
    INK
  );
  drawGlove(
    ctx,
    handX,
    handY,
    hero.anim === 'ex' ? 1.18 : 0.96,
    aimAngle,
    hero.shootTimer > 0 || hero.muzzleTimer > 0 || hero.anim === 'ex',
    hero.parryTimer > 0 ? '#ffd0e8' : CREAM
  );

  if (hero.muzzleTimer > 0) {
    const fx = handX + Math.cos(aimAngle) * 20;
    const fy = handY + Math.sin(aimAngle) * 20;
    drawComicStar(ctx, fx, fy, 15, 7, 5, time * 14, '#ffe26a', INK, 2);
  }

  if (isParrySpin) ctx.restore();
  ctx.restore();

  // Subtle tiny P1 / P2 badge above heads in co-op (drawn unflipped)
  if (isP2) {
    ctx.save();
    ctx.font = 'bold 12px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeText('P2', hero.x, hero.y - 122);
    ctx.fillStyle = '#73f5c4';
    ctx.fillText('P2', hero.x, hero.y - 122);
    ctx.restore();
  }
}

function drawHeroGhost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  time: number,
  revivable: boolean
): void {
  const gx = x + Math.sin(time * 5) * 10;
  if (revivable) {
    drawParryHalo(ctx, gx, y - 48, 30, time);
  }
  ctx.save();
  ctx.translate(gx, y);

  ctx.strokeStyle = '#ffdf70';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -82 + Math.sin(time * 7) * 2, 18, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = revivable ? '#ffb5d8' : '#e8f1fa';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, -48, 22, Math.PI, 0, false);
  ctx.lineTo(24, -14);
  for (let i = 0; i < 4; i++) {
    const px = 24 - (i + 1) * 12;
    const py = -14 + (i % 2 === 0 ? 9 : -4) + boil(i + 5, frame, 2.2);
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute pink heart chest for revivable co-op partner!
  if (revivable) {
    ctx.fillStyle = PARRY_PINK;
    ctx.beginPath();
    ctx.arc(-5, -36, 5.5, 0, Math.PI * 2);
    ctx.arc(5, -36, 5.5, 0, Math.PI * 2);
    ctx.moveTo(-10, -34);
    ctx.lineTo(0, -22);
    ctx.lineTo(10, -34);
    ctx.fill();
  }

  drawPieEye(ctx, -7, -48, 5.5, 7, 0, 0.3, 1, 0, false);
  drawPieEye(ctx, 7, -48, 5.5, 7, 0, 0.3, -1, 0, false);
  ctx.restore();
}
