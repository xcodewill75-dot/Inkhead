import { useRef, useState } from 'react';
import { InputManager } from '../game/input';
import { I18N, Language } from '../game/types';

interface Props {
  input: InputManager;
  language: Language;
  cards: number;
  visible: boolean;
}

// Clean mobile controls — dedicated PARRY button removed! Double-tap JUMP mid-air to parry!

export function MobileControls({ input, language, cards, visible }: Props) {
  const t = I18N[language];
  const stickRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [pressed, setPressed] = useState<Record<string, boolean>>({});

  if (!visible) return null;

  const MAX_R = 44;

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_R) {
      dx = (dx / dist) * MAX_R;
      dy = (dy / dist) * MAX_R;
    }
    setKnob({ x: dx, y: dy });
    input.setTouchMove(dx / MAX_R, dy / MAX_R);
  };

  const endStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    input.setTouchMove(0, 0);
  };

  const btnCls = (id: string, base: string) =>
    `select-none touch-none rounded-full border-[3px] border-[#1e1611] shadow-[0_3px_0_#1e1611] font-display text-[11px] flex items-center justify-center transition-transform ${
      pressed[id] ? 'scale-92 translate-y-0.5' : ''
    } ${base}`;

  const setP = (id: string, down: boolean) =>
    setPressed((prev) => ({ ...prev, [id]: down }));

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
      {/* Left Virtual Analog Joystick */}
      <div
        ref={stickRef}
        className="pointer-events-auto touch-none relative w-32 h-32 rounded-full bg-[#1e1611]/35 border-[3px] border-[#f5e6c8]/70 backdrop-blur-[1px] flex items-center justify-center"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={endStick}
        onPointerCancel={endStick}
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="w-14 h-14 rounded-full bg-[#f5e6c8]/90 border-[3px] border-[#1e1611] shadow-[0_3px_0_#1e1611]"
        />
      </div>

      {/* Right Ergonomic Action Buttons (NO separate Parry button — Jump twice mid-air!) */}
      <div className="pointer-events-auto touch-none relative w-56 h-40">
        {/* Switch Shot-A / Shot-B */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            setP('switch', true);
            input.triggerTouchSwitch();
          }}
          onPointerUp={() => setP('switch', false)}
          onPointerCancel={() => setP('switch', false)}
          className={`${btnCls('switch', 'bg-[#3a91a6]/92 text-[#fff6df]')} absolute top-0 right-0 w-12 h-12 text-[10px]`}
        >
          A/B
        </button>

        {/* Lock Aim */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            setP('lock', true);
            input.setTouchLock(true);
          }}
          onPointerUp={() => {
            setP('lock', false);
            input.setTouchLock(false);
          }}
          onPointerCancel={() => {
            setP('lock', false);
            input.setTouchLock(false);
          }}
          className={`${btnCls('lock', 'bg-[#6e6456]/90 text-[#fff6df]')} absolute top-2 left-0 w-12 h-12 text-[10px]`}
        >
          {language === 'ru' ? 'СТОП' : 'LOCK'}
        </button>

        {/* EX Super */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            setP('ex', true);
            input.triggerTouchEx();
          }}
          onPointerUp={() => setP('ex', false)}
          onPointerCancel={() => setP('ex', false)}
          className={`${btnCls(
            'ex',
            cards >= 1
              ? 'bg-[#2c7ee6] text-[#fff8e2] opacity-100'
              : 'bg-[#5c6570]/65 text-[#e8e0cf]/65 opacity-70'
          )} absolute top-0 right-16 w-14 h-14`}
        >
          {t.exSuper}
        </button>

        {/* Dash */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            setP('dash', true);
            input.triggerTouchDash();
          }}
          onPointerUp={() => setP('dash', false)}
          onPointerCancel={() => setP('dash', false)}
          className={`${btnCls('dash', 'bg-[#ebb242]/92 text-[#1e1611]')} absolute bottom-12 left-0 w-14 h-14`}
        >
          {t.dash}
        </button>

        {/* Shoot */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            setP('shoot', true);
            input.setTouchShoot(true);
          }}
          onPointerUp={() => {
            setP('shoot', false);
            input.setTouchShoot(false);
          }}
          onPointerCancel={() => {
            setP('shoot', false);
            input.setTouchShoot(false);
          }}
          className={`${btnCls('shoot', 'bg-[#c93e2e]/92 text-[#fff6df]')} absolute bottom-0 left-12 w-16 h-16`}
        >
          {t.shoot}
        </button>

        {/* Jump (2x mid-air = Parry!) */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            setP('jump', true);
            input.setTouchJump(true);
          }}
          onPointerUp={() => {
            setP('jump', false);
            input.setTouchJump(false);
          }}
          onPointerCancel={() => {
            setP('jump', false);
            input.setTouchJump(false);
          }}
          className={`${btnCls('jump', 'bg-[#f5e6c8]/94 text-[#1e1611]')} absolute bottom-0 right-0 w-17 h-17`}
        >
          {t.jump}
        </button>
      </div>
    </div>
  );
}
