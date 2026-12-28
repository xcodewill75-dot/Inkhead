import { EnemyProjectile, GROUND_Y, Particle, PlayerBullet } from './types';
import {
  CREAM,
  INK,
  PARRY_PINK,
  drawComicStar,
  drawParryHalo,
  drawPieEye,
} from './drawUtils';

export function drawPlayerBullet(
  ctx: CanvasRenderingContext2D,
  b: PlayerBullet,
  time: number
): void {
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.isEx) {
    ctx.rotate(b.angle);
    const pulse = 1 + Math.sin(time * 28) * 0.1;
    ctx.scale(pulse, pulse);
    drawComicStar(ctx, 0, 0, b.radius * 1.38, b.radius * 0.72, 8, time * 14, '#2f72d6', INK, 3.2);
    ctx.fillStyle = '#8cc7ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(6, 0, b.radius * 0.65, b.radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (b.weapon === 'spread') {
    ctx.rotate(b.angle);
    ctx.fillStyle = '#e63c30';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(b.radius * 1.4, 0);
    ctx.lineTo(-b.radius, -b.radius * 0.75);
    ctx.lineTo(-b.radius * 0.35, 0);
    ctx.lineTo(-b.radius, b.radius * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (b.weapon === 'chaser') {
    drawComicStar(ctx, 0, 0, b.radius * 1.25, b.radius * 0.55, 5, time * 16, '#39c77f', INK, 2.2);
  } else if (b.weapon === 'roundabout') {
    ctx.rotate(time * 22);
    ctx.fillStyle = '#f2b830';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 1.15, 0.4, Math.PI * 1.65);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (b.weapon === 'lobber') {
    const wobble = 1 + Math.sin(time * 18) * 0.08;
    ctx.scale(wobble, 1 / wobble);
    ctx.fillStyle = '#9b4de0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e7c6ff';
    ctx.beginPath();
    ctx.ellipse(-b.radius * 0.3, -b.radius * 0.35, b.radius * 0.42, b.radius * 0.25, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(b.angle);
    ctx.fillStyle = '#3388ee';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(b.radius * 1.35, 0);
    ctx.quadraticCurveTo(0, -b.radius * 0.9, -b.radius * 1.4, -b.radius * 0.25);
    ctx.quadraticCurveTo(-b.radius * 1.85, 0, -b.radius * 1.4, b.radius * 0.25);
    ctx.quadraticCurveTo(0, b.radius * 0.9, b.radius * 1.35, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2f4ff';
    ctx.beginPath();
    ctx.ellipse(b.radius * 0.4, -1.5, b.radius * 0.48, b.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawEnemyProjectile(
  ctx: CanvasRenderingContext2D,
  p: EnemyProjectile,
  time: number
): void {
  if (p.kind === 'spotlight_beam' || p.kind === 'lightning_bolt') {
    const w = p.width ?? 64;
    const isWarn = (p.telegraph ?? 0) > 0;
    ctx.save();
    if (isWarn) {
      const blink = Math.sin(time * 28) > 0 ? 0.34 : 0.16;
      ctx.fillStyle =
        p.kind === 'lightning_bolt'
          ? `rgba(140, 238, 255, ${blink})`
          : `rgba(255, 224, 110, ${blink})`;
      ctx.fillRect(p.x - w * 0.35, 0, w * 0.7, GROUND_Y);
      ctx.fillStyle = p.kind === 'lightning_bolt' ? '#92f0ff' : '#ffd859';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(p.x, GROUND_Y - 36);
      ctx.lineTo(p.x - 16, GROUND_Y - 8);
      ctx.lineTo(p.x + 16, GROUND_Y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'spotlight_beam') {
      const grad = ctx.createLinearGradient(p.x, 0, p.x, GROUND_Y);
      grad.addColorStop(0, 'rgba(255, 240, 140, 0.92)');
      grad.addColorStop(1, 'rgba(255, 200, 75, 0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - w * 0.5, 0, w, GROUND_Y + 6);
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 3;
      ctx.strokeRect(p.x - w * 0.5, 0, w, GROUND_Y + 6);
    } else {
      ctx.fillStyle = '#d4fbff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      const segs = 9;
      ctx.moveTo(p.x - 18, 0);
      for (let i = 1; i <= segs; i++) {
        const y = (i / segs) * GROUND_Y;
        const jx = (i % 2 === 0 ? -1 : 1) * (18 + Math.sin(time * 40 + i) * 8);
        ctx.lineTo(p.x + jx, y);
      }
      for (let i = segs; i >= 0; i--) {
        const y = (i / segs) * GROUND_Y;
        const jx = (i % 2 === 0 ? 1 : -1) * 14;
        ctx.lineTo(p.x + jx + 16, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (p.parryable && !p.parried) {
    drawParryHalo(ctx, p.x, p.y, p.radius, time);
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  const mainCol = p.parryable ? PARRY_PINK : p.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  switch (p.kind) {
    case 'sugar':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.roundRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-p.radius + 5, -p.radius + 5, 9, 9);
      break;
    case 'steam_ring':
    case 'sound_ring':
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 0.65, p.radius * 1.12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 8;
      ctx.stroke();
      break;
    case 'tea_drop':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.moveTo(0, -p.radius * 1.25);
      ctx.quadraticCurveTo(p.radius * 1.1, 0, 0, p.radius);
      ctx.quadraticCurveTo(-p.radius * 1.1, 0, 0, -p.radius * 1.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'tea_bag':
      ctx.beginPath();
      ctx.moveTo(0, -p.radius - 14);
      ctx.lineTo(0, -p.radius + 2);
      ctx.stroke();
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.roundRect(-p.radius * 0.85, -p.radius * 0.75, p.radius * 1.7, p.radius * 1.55, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.fillRect(-6, -p.radius - 20, 12, 10);
      ctx.strokeRect(-6, -p.radius - 20, 12, 10);
      break;
    case 'cinder':
      drawComicStar(ctx, 0, 0, p.radius * 1.2, p.radius * 0.65, 6, time * 8, mainCol, INK, 2.5);
      break;
    case 'shockwave':
    case 'tide_wave':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(0, p.radius * 0.25, p.radius * 1.12, Math.PI, 0, false);
      ctx.quadraticCurveTo(p.radius * 0.8, p.radius * 0.6, p.radius * 1.25, p.radius * 0.8);
      ctx.lineTo(-p.radius * 1.25, p.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(-p.radius * 0.3, -p.radius * 0.55, 9, 0, Math.PI * 2);
      ctx.arc(p.radius * 0.2, -p.radius * 0.62, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'mask_orb':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius, p.radius * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -8, -5, 5, 6.5, -0.3, 0, -1, 0.3);
      drawPieEye(ctx, 8, -5, 5, 6.5, -0.3, 0, -1, 0.3);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 8, 8, 0.1, Math.PI - 0.1);
      ctx.stroke();
      break;
    case 'silk_fan':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, p.radius * 1.25, -1.0, 1.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'note':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.ellipse(-6, 8, 12, 9, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(4, 6);
      ctx.lineTo(4, -22);
      ctx.lineTo(20, -14);
      ctx.stroke();
      break;
    case 'rose':
      drawComicStar(ctx, 0, 0, p.radius * 1.1, p.radius * 0.65, 5, 0, mainCol, INK, 2.6);
      ctx.fillStyle = '#ffe5f0';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'marionette': {
      const flash = (p.hitFlash ?? 0) > 0;
      ctx.fillStyle = flash ? '#fff9db' : '#c94338';
      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = flash ? '#fff9db' : '#f0d8b4';
      ctx.beginPath();
      ctx.arc(0, -34, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#261e1a';
      ctx.fillRect(-13, -58, 26, 18);
      ctx.strokeRect(-13, -58, 26, 18);
      drawPieEye(ctx, -6, -34, 4, 5, -0.4, 0, -1, 0.5);
      break;
    }
    case 'barrel':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3b281c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'clam':
    case 'pearl':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(-6, -7, 7, 4, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'buoy':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.fillRect(-p.radius + 2, -6, p.radius * 2 - 4, 12);
      ctx.strokeRect(-p.radius + 2, -6, p.radius * 2 - 4, 12);
      break;
    case 'torpedo':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.45, p.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.radius * 1.25, 0);
      ctx.lineTo(p.radius * 1.9, -12);
      ctx.lineTo(p.radius * 1.9, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -10, -2, 6, 6.5, -0.4, 0, -1, 0.7);
      break;
    case 'jellyfish':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(0, -2, p.radius, Math.PI, 0, false);
      ctx.quadraticCurveTo(p.radius * 0.4, 12, 0, 4);
      ctx.quadraticCurveTo(-p.radius * 0.4, 12, -p.radius, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 4;
      [-12, 0, 12].forEach((tx, idx) => {
        ctx.beginPath();
        ctx.moveTo(tx, 6);
        ctx.quadraticCurveTo(tx + Math.sin(time * 9 + idx) * 8, 18, tx, 28);
        ctx.stroke();
      });
      break;
    case 'swordfish':
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(44, 0);
      ctx.stroke();
      drawPieEye(ctx, 10, -3, 4.5, 5, 0.4, 0, 1, 0.6);
      break;
    case 'ghost': {
      const wave = Math.sin(time * 9 + p.wobblePhase) * 6;
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(0, -6, p.radius * 0.95, Math.PI, 0, false);
      ctx.lineTo(p.radius * 0.95, p.radius * 0.75);
      ctx.quadraticCurveTo(p.radius * 0.45, p.radius * 0.4 + wave, 0, p.radius * 0.85);
      ctx.quadraticCurveTo(-p.radius * 0.45, p.radius * 0.4 - wave, -p.radius * 0.95, p.radius * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -9, -8, 6, 7.5, -0.35, 0, -1, 0.45);
      drawPieEye(ctx, 9, -8, 6, 7.5, -0.35, 0, -1, 0.45);
      ctx.fillStyle = '#331222';
      ctx.beginPath();
      ctx.ellipse(0, 9, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'gear': {
      drawComicStar(ctx, 0, 0, p.radius * 1.25, p.radius * 0.82, 8, 0, mainCol, INK, 2.8);
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'pin': {
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.ellipse(0, 6, p.radius * 0.55, p.radius * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mainCol;
      ctx.fillRect(-p.radius * 0.45, -2, p.radius * 0.9, 9);
      ctx.strokeRect(-p.radius * 0.45, -2, p.radius * 0.9, 9);
      // Little cartoon flame on top!
      ctx.fillStyle = '#ffdf5e';
      ctx.beginPath();
      ctx.moveTo(0, -p.radius * 1.65);
      ctx.quadraticCurveTo(10, -p.radius * 0.7, 0, -p.radius * 0.5);
      ctx.quadraticCurveTo(-10, -p.radius * 0.7, 0, -p.radius * 1.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const alpha = Math.max(0, p.life / p.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  switch (p.kind) {
    case 'steam':
    case 'puff':
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, p.size), 0, Math.PI * 2);
      ctx.fill();
      if (p.kind === 'puff') ctx.stroke();
      break;
    case 'bubble':
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = 'rgba(175, 240, 255, 0.35)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'confetti':
    case 'feathers':
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
      ctx.strokeRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
      break;
    case 'star':
      drawComicStar(ctx, 0, 0, p.size, p.size * 0.48, 5, 0, p.color, INK, 2);
      break;
    case 'ring':
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, p.size), 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'heart':
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-p.size * 0.28, -p.size * 0.1, p.size * 0.35, 0, Math.PI * 2);
      ctx.arc(p.size * 0.28, -p.size * 0.1, p.size * 0.35, 0, Math.PI * 2);
      ctx.moveTo(-p.size * 0.58, 0);
      ctx.lineTo(0, p.size * 0.65);
      ctx.lineTo(p.size * 0.58, 0);
      ctx.fill();
      break;
    default:
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, p.size), 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
}
