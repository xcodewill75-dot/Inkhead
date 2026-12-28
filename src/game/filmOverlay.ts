// Authentic 1930s vintage film projector post-processing layer
// Uses pre-baked offscreen noise tile for silky 60fps mobile & desktop performance

export class FilmOverlay {
  private grainCanvas: HTMLCanvasElement;
  private grainCtx: CanvasRenderingContext2D | null;
  private scratchTimer = 0;
  private scratches: Array<{ x: number; w: number; alpha: number; life: number }> = [];
  private dustSpecks: Array<{ x: number; y: number; r: number; life: number }> = [];

  constructor() {
    this.grainCanvas = document.createElement('canvas');
    this.grainCanvas.width = 160;
    this.grainCanvas.height = 160;
    this.grainCtx = this.grainCanvas.getContext('2d');
    this.bakeGrain();
  }

  private bakeGrain(): void {
    if (!this.grainCtx) return;
    const w = this.grainCanvas.width;
    const h = this.grainCanvas.height;
    const img = this.grainCtx.createImageData(w, h);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() > 0.5 ? 245 : 22;
      data[i] = v;
      data[i + 1] = Math.max(0, v - 12);
      data[i + 2] = Math.max(0, v - 28);
      data[i + 3] = Math.floor(Math.random() * 24);
    }
    this.grainCtx.putImageData(img, 0, 0);
  }

  update(dt: number): void {
    this.scratchTimer -= dt;
    if (this.scratchTimer <= 0) {
      this.scratchTimer = 0.08 + Math.random() * 0.25;
      if (Math.random() < 0.55) {
        this.scratches.push({
          x: Math.random(),
          w: Math.random() < 0.3 ? 1.8 : 0.9,
          alpha: 0.14 + Math.random() * 0.16,
          life: 0.09 + Math.random() * 0.14,
        });
      }
      if (Math.random() < 0.65) {
        this.dustSpecks.push({
          x: Math.random(),
          y: Math.random(),
          r: 1 + Math.random() * 2.2,
          life: 0.08 + Math.random() * 0.1,
        });
      }
    }

    for (let i = this.scratches.length - 1; i >= 0; i--) {
      this.scratches[i].life -= dt;
      if (this.scratches[i].life <= 0) this.scratches.splice(i, 1);
    }
    for (let i = this.dustSpecks.length - 1; i >= 0; i--) {
      this.dustSpecks[i].life -= dt;
      if (this.dustSpecks[i].life <= 0) this.dustSpecks.splice(i, 1);
    }
  }

  draw(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    enabled: boolean,
    irisProgress = 1 // 0 = closed black circle, 1 = fully open
  ): void {
    ctx.save();

    if (enabled) {
      // Soft animated sepia grain shifted on ~18fps stepped projector cadence
      const step = Math.floor(time * 18);
      const ox = (step * 47) % 160;
      const oy = (step * 83) % 160;

      ctx.globalAlpha = 0.85;
      const pat = ctx.createPattern(this.grainCanvas, 'repeat');
      if (pat) {
        ctx.save();
        ctx.translate(-ox, -oy);
        ctx.fillStyle = pat;
        ctx.fillRect(ox, oy, w, h);
        ctx.restore();
      }

      // Subtle projector flicker
      const flicker = Math.sin(time * 24) * 0.012 + Math.sin(time * 43) * 0.008;
      if (flicker > 0) {
        ctx.fillStyle = `rgba(255, 240, 200, ${flicker})`;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = `rgba(24, 15, 8, ${-flicker * 1.4})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Vertical hairline film scratches
      for (const s of this.scratches) {
        const sx = s.x * w + Math.sin(time * 30 + s.x * 10) * 3;
        ctx.fillStyle = `rgba(250, 236, 205, ${s.alpha})`;
        ctx.fillRect(sx, 0, s.w, h);
      }

      // Tiny dust specks
      for (const d of this.dustSpecks) {
        ctx.fillStyle = `rgba(26, 18, 12, 0.42)`;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Warm antique projector vignette (always subtle for cohesive 1930s look)
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.34,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.75, 'rgba(26, 16, 10, 0.18)');
    grad.addColorStop(1, 'rgba(18, 11, 7, 0.62)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Classic 1930s cartoon iris transition
    if (irisProgress < 0.995) {
      const maxR = Math.hypot(w, h) * 0.62;
      const r = Math.max(0, irisProgress * maxR);
      ctx.fillStyle = '#120c08';
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2, true);
      ctx.fill();
    }

    ctx.restore();
  }
}
