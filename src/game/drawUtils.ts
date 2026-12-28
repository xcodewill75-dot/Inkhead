// Hand-inked 1930s rubber-hose cartoon drawing helpers

export const INK = '#1d1410';
export const CREAM = '#f6ebd4';
export const PARRY_PINK = '#ff54a7';
export const PARRY_LIGHT = '#ffd0e8';

// Deterministic tiny hand-drawn line boil offset keyed on 12fps animation frame
export function boil(seed: number, frame: number, amp = 1.4): number {
  const x = Math.sin(seed * 12.9898 + frame * 78.233) * 43758.5453;
  return ((x - Math.floor(x)) * 2 - 1) * amp;
}

export function drawPieEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  pupilX: number,
  pupilY: number,
  pieDir = 1,
  angry = 0,
  blink = false,
  dizzyPhase = -1
): void {
  ctx.save();
  ctx.translate(x, y);

  if (dizzyPhase >= 0) {
    // Classic spiral knockout eyes!
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.lineWidth = 2.1;
    const turns = 2.4;
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const ang = t * Math.PI * 2 * turns + dizzyPhase * 6;
      const r = t * Math.min(rx, ry) * 0.78;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Sclera
  ctx.fillStyle = CREAM;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (blink) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.92, ry * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Classic 1930s pie-cut pupil
  const prx = rx * 0.44;
  const pry = ry * 0.56;
  const px = pupilX * (rx - prx - 2);
  const py = pupilY * (ry - pry - 2);

  ctx.save();
  ctx.translate(px, py);
  ctx.fillStyle = INK;
  ctx.beginPath();
  const start = pieDir > 0 ? 0.35 : Math.PI - 0.85;
  const end = pieDir > 0 ? Math.PI * 2 - 0.35 : Math.PI + 0.85;
  if (pieDir > 0) {
    ctx.moveTo(0, 0);
    ctx.ellipse(0, 0, prx, pry, 0, 0.32, Math.PI * 2 - 0.45);
  } else {
    ctx.moveTo(0, 0);
    ctx.ellipse(0, 0, prx, pry, 0, Math.PI + 0.45, Math.PI * 3 - 0.32);
  }
  ctx.closePath();
  ctx.fill();
  void start;
  void end;
  ctx.restore();

  // Angry eyelid slash
  if (angry > 0) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-rx - 2, -ry * 0.5);
    ctx.lineTo(rx + 2, -ry * (0.5 - angry * 0.65));
    ctx.lineTo(rx + 2, -ry - 4);
    ctx.lineTo(-rx - 2, -ry - 4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawRubberLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  width: number,
  color = INK,
  outline = false
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (outline) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function drawGlove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  angle = 0,
  pointing = false,
  fill = CREAM
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  // Wrist cuff
  ctx.beginPath();
  ctx.roundRect(-13, -7, 10, 14, 4);
  ctx.fill();
  ctx.stroke();

  if (pointing) {
    // Classic Cuphead finger-gun hand!
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Extended pointing finger
    ctx.beginPath();
    ctx.roundRect(2, -4.5, 16, 7.5, 3.8);
    ctx.fill();
    ctx.stroke();

    // Thumb sticking up like a hammer
    ctx.beginPath();
    ctx.roundRect(-4, -14, 6.5, 11, 3.2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic puffy mitten glove
    ctx.beginPath();
    ctx.arc(2, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thumb
    ctx.beginPath();
    ctx.ellipse(-1, -9, 4.5, 6.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Three iconic cartoon knuckle lines
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(1, -2);
  ctx.moveTo(-4, 2);
  ctx.lineTo(1, 2);
  ctx.stroke();

  ctx.restore();
}

export function drawComicStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  points: number,
  rot: number,
  fill: string,
  stroke = INK,
  lineWidth = 2.4
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  heightAboveGround: number,
  baseRx: number
): void {
  const factor = Math.max(0.28, 1 - heightAboveGround / 340);
  ctx.save();
  ctx.fillStyle = `rgba(29, 20, 16, ${0.34 * factor})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, baseRx * factor, Math.max(5, baseRx * 0.16 * factor), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawParryHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const pulse = 1 + Math.sin(time * 16) * 0.1;
  ctx.strokeStyle = `rgba(255, 110, 185, 0.72)`;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -time * 40;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.28 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
