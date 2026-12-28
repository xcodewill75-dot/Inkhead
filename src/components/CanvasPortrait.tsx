import { useEffect, useRef } from 'react';
import { CaptainBarnacle } from '../game/bosses/barnacle';
import { MasterTicktock } from '../game/bosses/clockmaster';
import { SirKettleton } from '../game/bosses/kettleton';
import { BaronBoppo } from '../game/bosses/ringmaster';
import { MadameVelvet } from '../game/bosses/velvet';
import { drawHero } from '../game/heroRenderer';
import { drawComicStar } from '../game/drawUtils';
import { GROUND_Y, HeroEntity, StageId } from '../game/types';

type PortraitSubject = 'hero' | StageId;

interface Props {
  subject: PortraitSubject;
  width?: number;
  height?: number;
  className?: string;
}

export function CanvasPortrait({ subject, width = 180, height = 180, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const kettle = subject === 'kettleton' ? new SirKettleton('regular') : null;
    const velvet = subject === 'velvet' ? new MadameVelvet('regular') : null;
    const crab = subject === 'barnacle' ? new CaptainBarnacle('regular') : null;
    const ringmaster = subject === 'ringmaster' ? new BaronBoppo('regular') : null;
    const clockmaster = subject === 'clockmaster' ? new MasterTicktock('regular') : null;

    const fakeHero: HeroEntity = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      w: 44,
      h: 82,
      facing: 1,
      grounded: true,
      ducking: false,
      aimX: 1,
      aimY: 0,
      hp: 4,
      maxHp: 4,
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
      anim: 'victory',
      animTime: 0,
      blinkTimer: 1,
      stepTimer: 0,
      squashX: 1,
      squashY: 1,
      ghostY: 0,
      playerIndex: 1,
      ghostRevivable: false,
      spreadToggle: 0,
    };

    const draw = (ts: number) => {
      const t = (ts - start) / 1000;
      const frame = Math.floor(t * 12);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      if (subject === 'hero') {
        fakeHero.animTime = t;
        fakeHero.anim = Math.sin(t * 1.1) > 0.35 ? 'victory' : 'idle';
        ctx.translate(canvas.width * 0.48, canvas.height * 0.88);
        ctx.scale(canvas.width / 138, canvas.height / 138);
        drawHero(ctx, fakeHero, frame, t);
      } else if (kettle) {
        ctx.translate(canvas.width * 0.56, canvas.height * 0.9);
        const s = canvas.width / 290;
        ctx.scale(s, s);
        ctx.translate(-975, -GROUND_Y);
        kettle.draw(ctx, frame, t);
      } else if (velvet) {
        ctx.translate(canvas.width * 0.5, canvas.height * 0.58);
        const s = canvas.width / 285;
        ctx.scale(s, s);
        ctx.translate(-960, -330);
        velvet.draw(ctx, frame, t);
      } else if (crab) {
        ctx.translate(canvas.width * 0.5, canvas.height * 0.94);
        const s = canvas.width / 320;
        ctx.scale(s, s);
        ctx.translate(-985, -GROUND_Y);
        crab.draw(ctx, frame, t);
      } else if (ringmaster) {
        ctx.translate(canvas.width * 0.5, canvas.height * 0.94);
        const s = canvas.width / 315;
        ctx.scale(s, s);
        ctx.translate(-940, -GROUND_Y);
        ringmaster.draw(ctx, frame, t);
      } else if (clockmaster) {
        ctx.translate(canvas.width * 0.5, canvas.height * 0.54);
        const s = canvas.width / 300;
        ctx.scale(s, s);
        ctx.translate(-965, -330);
        clockmaster.draw(ctx, frame, t);
      } else if (subject === 'mausoleum_1' || subject === 'mausoleum_2') {
        // Golden Chalice Urn & Pink Ghost emblem!
        ctx.translate(canvas.width * 0.5, canvas.height * 0.55 + Math.sin(t * 3) * 4);
        const r = canvas.width * 0.25;
        drawComicStar(ctx, 0, -r * 0.2, r * 1.45, r * 0.72, 6, t * 0.8, '#8a52c4', '#1d1410', 3);
        ctx.fillStyle = '#f5c63b';
        ctx.strokeStyle = '#1d1410';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.78, r * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff7ab8';
        ctx.beginPath();
        ctx.arc(0, -r * 0.3, r * 0.44, Math.PI, 0, false);
        ctx.lineTo(r * 0.44, r * 0.25);
        ctx.lineTo(-r * 0.44, r * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (subject === 'rungun_1' || subject === 'rungun_2') {
        // Spinning gold Run & Gun coin + arrow banner emblem!
        ctx.translate(canvas.width * 0.5, canvas.height * 0.5);
        const r = canvas.width * 0.32;
        ctx.fillStyle = subject === 'rungun_1' ? '#3d995c' : '#4a6b8c';
        ctx.strokeStyle = '#1d1410';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.scale(Math.abs(Math.cos(t * 2.5)) * 0.45 + 0.55, 1);
        ctx.fillStyle = '#ffcf3b';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1d1410';
        ctx.font = `900 ${Math.round(r * 0.85)}px "Yeseva One", serif`;
        ctx.textAlign = 'center';
        ctx.fillText('¢', 0, r * 0.28);
      } else {
        // Carnival duck bullseye emblem
        ctx.translate(canvas.width * 0.5, canvas.height * 0.5);
        ctx.rotate(Math.sin(t * 2.5) * 0.08);
        const r = canvas.width * 0.36;
        ['#c9382e', '#f6ebd4', '#c9382e', '#f0c456'].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.strokeStyle = '#1d1410';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, r * (1 - i * 0.24), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [subject]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={className}
      aria-hidden="true"
    />
  );
}
