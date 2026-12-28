import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Award, Coins, Play, ShoppingBag, Users, Volume2, X } from 'lucide-react';
import { ASSET_PATHS } from '../game/assets';
import { countClearedBosses } from '../game/storage';
import {
  Difficulty,
  DIFFICULTY_INFO,
  I18N,
  ISLE_INFO,
  IsleId,
  Language,
  STAGES,
  SaveProgress,
  SaveSlotId,
  StageId,
  getFlagColor,
} from '../game/types';
import { Globe, IdCard } from 'lucide-react';
import { CanvasPortrait } from './CanvasPortrait';

interface Props {
  language: Language;
  defaultDifficulty: Difficulty;
  coopEnabled: boolean;
  showTouchJoystick: boolean;
  activeSlot: SaveSlotId;
  onlineConnected: boolean;
  progress: SaveProgress;
  onToggleCoop: () => void;
  onOpenOnline: () => void;
  onOpenEquipCard: () => void;
  onOpenSaveSlots: () => void;
  onSelectStage: (stageId: StageId, difficulty: Difficulty) => void;
  onOpenShop: () => void;
  onBackTitle: () => void;
  onOpenOptions: () => void;
  onOpenCollection: () => void;
  onFootstep: () => void;
  onTestSound: () => void;
}

// Waving victory pennant flag! Red (< A-), Yellow (A-..A+), Rainbow (S!)
function VictoryFlag({ color }: { color: 'red' | 'yellow' | 'rainbow' }) {
  const fill =
    color === 'red' ? '#d1342c' : color === 'yellow' ? '#f5c63b' : 'url(#rainbowGrad)';
  return (
    <svg
      width="32"
      height="42"
      viewBox="0 0 32 42"
      className="drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)] pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rainbowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff3b5c">
            <animate attributeName="stop-color" values="#ff3b5c;#ffcb3b;#3be87a;#38a5ff;#b84dff;#ff3b5c" dur="2.4s" repeatCount="indefinite" />
          </stop>
          <stop offset="50%" stopColor="#ffcb3b">
            <animate attributeName="stop-color" values="#ffcb3b;#3be87a;#38a5ff;#b84dff;#ff3b5c;#ffcb3b" dur="2.4s" repeatCount="indefinite" />
          </stop>
          <stop offset="100%" stopColor="#38a5ff">
            <animate attributeName="stop-color" values="#38a5ff;#b84dff;#ff3b5c;#ffcb3b;#3be87a;#38a5ff" dur="2.4s" repeatCount="indefinite" />
          </stop>
        </linearGradient>
      </defs>
      {/* Pole */}
      <line x1="6" y1="3" x2="6" y2="40" stroke="#1e1611" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="6" cy="4" r="3.2" fill="#f0c456" stroke="#1e1611" strokeWidth="1.5" />
      {/* Waving Pennant */}
      <path d="M7 6 Q 19 2 30 11 Q 19 18 7 18 Z" fill={fill} stroke="#1e1611" strokeWidth="2.2">
        <animate
          attributeName="d"
          values="M7 6 Q 19 2 30 11 Q 19 18 7 18 Z;M7 6 Q 19 10 29 12 Q 18 15 7 18 Z;M7 6 Q 19 2 30 11 Q 19 18 7 18 Z"
          dur="1.4s"
          repeatCount="indefinite"
        />
      </path>
    </svg>
  );
}

export function WorldMap({
  language,
  defaultDifficulty,
  coopEnabled,
  showTouchJoystick,
  activeSlot,
  onlineConnected,
  progress,
  onToggleCoop,
  onOpenOnline,
  onOpenEquipCard,
  onOpenSaveSlots,
  onSelectStage,
  onOpenShop,
  onBackTitle,
  onOpenOptions,
  onOpenCollection,
  onFootstep,
  onTestSound,
}: Props) {
  const t = I18N[language];
  const mapRef = useRef<HTMLDivElement | null>(null);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPtrRef = useRef<number | null>(null);
  const joyVecRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef(new Set<string>());
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const posRef = useRef({ x: 35, y: 58 });
  const stepAccumRef = useRef(0);

  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const [isle, setIsle] = useState<IsleId>(1);
  const [playerPos, setPlayerPos] = useState({ x: 35, y: 58 });
  const [facing, setFacing] = useState<1 | -1>(1);
  const [isMoving, setIsMoving] = useState(false);
  const [nearNode, setNearNode] = useState<StageId | 'shop' | null>(null);
  const [modalStage, setModalStage] = useState<StageId | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);

  const isleInfo = ISLE_INFO[isle];
  const isleStages = STAGES.filter((s) => s.isle === isle);
  const shopPos = isleInfo.shopPos;
  const clearedCount = countClearedBosses(progress);

  const switchIsle = (next: IsleId) => {
    setIsle(next);
    const start = next === 1 ? { x: 35, y: 58 } : next === 2 ? { x: 42, y: 54 } : { x: 50, y: 56 };
    posRef.current = start;
    targetRef.current = null;
    setPlayerPos(start);
    setNearNode(null);
  };

  // Keyboard walking loop across the island
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);

      if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && !modalStage) {
        if (nearNode === 'shop') {
          onOpenShop();
        } else if (nearNode) {
          setModalStage(nearNode);
        }
      } else if ((e.code === 'Tab' || e.code === 'KeyI') && !modalStage) {
        e.preventDefault();
        onOpenEquipCard();
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', down, { passive: false });
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [modalStage, nearNode, onOpenShop, onOpenEquipCard]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;

      let vx = 0;
      let vy = 0;
      if (!modalStage) {
        const k = keysRef.current;
        if (k.has('KeyA') || k.has('ArrowLeft')) vx -= 1;
        if (k.has('KeyD') || k.has('ArrowRight')) vx += 1;
        if (k.has('KeyW') || k.has('ArrowUp')) vy -= 1;
        if (k.has('KeyS') || k.has('ArrowDown')) vy += 1;
        vx += joyVecRef.current.x;
        vy += joyVecRef.current.y;

        if (Math.hypot(vx, vy) > 0.12) {
          targetRef.current = null;
        } else if (targetRef.current) {
          const dx = targetRef.current.x - posRef.current.x;
          const dy = targetRef.current.y - posRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1.2) {
            vx = dx / dist;
            vy = dy / dist;
          } else {
            targetRef.current = null;
          }
        }
      }

      const speed = 26;
      const len = Math.hypot(vx, vy);
      if (len > 0.01) {
        vx /= Math.max(1, len);
        vy /= Math.max(1, len);
        const nx = Math.max(14, Math.min(89, posRef.current.x + vx * speed * dt));
        const ny = Math.max(16, Math.min(78, posRef.current.y + vy * speed * dt));
        posRef.current = { x: nx, y: ny };
        setPlayerPos({ x: nx, y: ny });
        if (Math.abs(vx) > 0.1) setFacing(vx > 0 ? 1 : -1);
        setIsMoving(true);
        stepAccumRef.current += dt;
        if (stepAccumRef.current >= 0.24) {
          stepAccumRef.current = 0;
          onFootstep();
        }
      } else {
        setIsMoving(false);
      }

      // Check proximity to stages on current isle or Shop
      let closest: StageId | 'shop' | null = null;
      let bestDist = 11.5;
      for (const s of STAGES.filter((x) => x.isle === isle)) {
        const d = Math.hypot(posRef.current.x - s.mapX, posRef.current.y - s.mapY);
        if (d < bestDist) {
          bestDist = d;
          closest = s.id;
        }
      }
      const sp = ISLE_INFO[isle].shopPos;
      const dShop = Math.hypot(posRef.current.x - sp.x, posRef.current.y - sp.y);
      if (dShop < bestDist) {
        closest = 'shop';
      }
      setNearNode(closest);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [modalStage, onFootstep, isle]);

  const handleMapTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (modalStage) return;
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    targetRef.current = {
      x: Math.max(14, Math.min(89, px)),
      y: Math.max(16, Math.min(78, py)),
    };
  };

  const selectedMeta = modalStage ? STAGES.find((s) => s.id === modalStage)! : null;
  const selectedRec = modalStage ? progress.stages[modalStage] : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#2b3c40] flex flex-col">
      <img
        src={ASSET_PATHS.isles[isle]}
        alt={isleInfo.name[language]}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-[#1c130d]/15 pointer-events-none" />

      {/* Top HUD Bar */}
      <header className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-gradient-to-b from-[#1d140e]/85 to-transparent">
        <button
          onClick={onBackTitle}
          className="vintage-btn bg-[#f5e6c8] text-[#1e1611] px-3 py-1.5 rounded-xl flex items-center gap-1 font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">{t.back}</span>
        </button>

        {/* Isle I / II / III Switcher Tabs */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {([1, 2, 3] as IsleId[]).map((id) => (
            <button
              key={id}
              onClick={() => switchIsle(id)}
              className={`vintage-btn px-2.5 sm:px-3.5 py-1 rounded-xl font-display text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
                isle === id
                  ? 'bg-[#c93e2e] text-[#fff6df]'
                  : 'bg-[#f5e6c8]/90 text-[#1e1611]'
              }`}
            >
              {id === 1 ? 'I' : id === 2 ? 'II' : 'III'}
            </button>
          ))}
          <div className="hidden lg:block font-display text-sm text-[#f9ebc8] ink-outline-sm ml-1.5 whitespace-nowrap">
            {isleInfo.name[language]} · {clearedCount}/5
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Instant Sound Unlock/Check Button */}
          <button
            onClick={onTestSound}
            className="vintage-btn bg-[#ffe078] text-[#1e1611] p-1.5 rounded-xl cursor-pointer"
            aria-label={t.soundCheck}
            title={t.soundCheck}
          >
            <Volume2 className="w-4 h-4" />
          </button>
          {/* Coins counter */}
          <div className="flex items-center gap-1 bg-[#ffe078] border-2 border-[#1e1611] shadow-[0_2px_0_#1e1611] rounded-lg px-2.5 py-1 text-xs sm:text-sm font-display text-[#1e1611] tabular-nums">
            <Coins className="w-3.5 h-3.5" />
            <span>{progress.coins}</span>
          </div>

          {/* Save Slot Switcher Badge (A / B / C) */}
          <button
            onClick={onOpenSaveSlots}
            className="vintage-btn bg-[#d9674e] text-[#fff6df] px-2.5 py-1 rounded-xl font-display text-xs sm:text-sm cursor-pointer"
            title={language === 'ru' ? 'Слот сохранения' : 'Save Slot'}
          >
            {activeSlot}
          </button>

          {/* Equip Card (Cuphead-style Inventory!) */}
          <button
            onClick={onOpenEquipCard}
            className="vintage-btn bg-[#c9674e] text-[#fff6df] px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Tab / I"
          >
            <IdCard className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{language === 'ru' ? 'КАРТА' : 'EQUIP'}</span>
          </button>

          {/* Online Co-op (Render WebSocket) */}
          <button
            onClick={onOpenOnline}
            className={`vintage-btn px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              onlineConnected ? 'bg-[#2a9c6d] text-[#fff8e6]' : 'bg-[#f5e6c8] text-[#1e1611]'
            }`}
            title={language === 'ru' ? 'Онлайн кооп' : 'Online Co-op'}
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{language === 'ru' ? 'ОНЛАЙН' : 'ONLINE'}</span>
          </button>

          {/* 2P Local Co-op Toggle */}
          <button
            onClick={onToggleCoop}
            className={`vintage-btn px-2 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              coopEnabled ? 'bg-[#2a9c6d] text-[#fff8e6]' : 'bg-[#f5e6c8] text-[#1e1611]'
            }`}
            title={coopEnabled ? t.coop : t.solo}
          >
            <Users className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{coopEnabled ? '2P' : '1P'}</span>
          </button>

          {/* Shop Button */}
          <button
            onClick={onOpenShop}
            className="vintage-btn bg-[#f0c456] text-[#1e1611] px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.shop}</span>
          </button>

          <button
            onClick={onOpenCollection}
            className="vintage-btn bg-[#f5e6c8] text-[#1e1611] p-1.5 sm:px-2 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
            aria-label={t.collection}
          >
            <Award className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenOptions}
            className="vintage-btn bg-[#f5e6c8] text-[#1e1611] px-2.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer whitespace-nowrap hidden sm:inline-flex"
          >
            {t.options}
          </button>
        </div>
      </header>

      {/* Walkable Island Arena */}
      <div
        ref={mapRef}
        onClick={handleMapTap}
        className="relative flex-1 w-full cursor-pointer"
      >
        {/* Dotted map paths */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {isle === 1 && (
            <>
              <path
                d="M 24.5 70 Q 25 52 27 36 Q 42 26 56 19 Q 72 28 84 42"
                fill="none"
                stroke="#f7ebd0"
                strokeWidth="0.6"
                strokeDasharray="1.8 1.5"
                strokeLinecap="round"
                opacity="0.85"
              />
              <path
                d="M 24.5 70 Q 40 66 52 63 Q 68 54 84 42"
                fill="none"
                stroke="#f7ebd0"
                strokeWidth="0.55"
                strokeDasharray="1.5 1.5"
                strokeLinecap="round"
                opacity="0.72"
              />
            </>
          )}
          {isle === 2 && (
            <path
              d="M 28 68 Q 28 48 28 28 Q 42 24 57 24 Q 65 45 71 66 Q 50 70 28 68"
              fill="none"
              stroke="#f7ebd0"
              strokeWidth="0.6"
              strokeDasharray="1.8 1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
          )}
          {isle === 3 && (
            <path
              d="M 50 71 Q 32 60 21 42 Q 34 30 51 26 Q 68 32 76 44 Q 65 62 50 71"
              fill="none"
              stroke="#f7ebd0"
              strokeWidth="0.6"
              strokeDasharray="1.8 1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
          )}
        </svg>

        {/* Boss, Mausoleum, Run&Gun & Gallery Landmarks + Victory Flagpoles */}
        {isleStages.map((stage) => {
          const rec = progress.stages[stage.id];
          const flag = getFlagColor(rec?.bestRank);
          const isNear = nearNode === stage.id;
          return (
            <div
              key={stage.id}
              style={{ left: `${stage.mapX}%`, top: `${stage.mapY}%` }}
              onClick={(e) => {
                e.stopPropagation();
                targetRef.current = { x: stage.mapX, y: stage.mapY };
                if (isNear) setModalStage(stage.id);
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center cursor-pointer"
            >
              {/* Waving Victory Flag beside beaten stage! */}
              {flag !== 'none' && (
                <div className="absolute -top-8 -right-6 z-20">
                  <VictoryFlag color={flag} />
                </div>
              )}

              <div
                className={`rounded-full border-[3.5px] border-[#1e1611] shadow-[0_5px_0_#1e1611] overflow-hidden transition-transform ${
                  isNear
                    ? 'w-16 h-16 sm:w-20 sm:h-20 bg-[#ffe79c] scale-110'
                    : 'w-13 h-13 sm:w-16 sm:h-16 bg-[#f5e6c8]'
                }`}
              >
                <CanvasPortrait subject={stage.id} width={110} height={110} className="w-full h-full" />
              </div>

              <span className="mt-1 px-2 py-0.5 rounded border-2 border-[#1e1611] bg-[#f5e6c8] text-[#1e1611] font-display text-[10px] sm:text-xs whitespace-nowrap shadow-[0_2px_0_#1e1611]">
                {stage.name[language]}
                {rec?.bestRank ? ` · ${rec.bestRank}` : ''}
              </span>

              {/* Approach & Enter Prompt */}
              {isNear && !modalStage && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setModalStage(stage.id);
                  }}
                  className="vintage-btn mt-1.5 bg-[#c93e2e] text-[#fff6df] px-3.5 py-1 rounded-lg font-display text-xs sm:text-sm animate-bounce cursor-pointer whitespace-nowrap"
                >
                  {t.enter} [E]
                </button>
              )}
            </div>
          );
        })}

        {/* Walkable Inkwell Shop Landmark */}
        <div
          style={{ left: `${shopPos.x}%`, top: `${shopPos.y}%` }}
          onClick={(e) => {
            e.stopPropagation();
            targetRef.current = { x: shopPos.x, y: shopPos.y };
            if (nearNode === 'shop') onOpenShop();
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center cursor-pointer"
        >
          <div
            className={`rounded-2xl border-[3.5px] border-[#1e1611] shadow-[0_5px_0_#1e1611] flex items-center justify-center transition-transform ${
              nearNode === 'shop'
                ? 'w-16 h-16 bg-[#ffe27a] scale-110'
                : 'w-14 h-14 bg-[#f0c456]'
            }`}
          >
            <ShoppingBag className="w-7 h-7 text-[#1e1611]" />
          </div>
          <span className="mt-1 px-2 py-0.5 rounded border-2 border-[#1e1611] bg-[#ffe078] text-[#1e1611] font-display text-[11px] whitespace-nowrap shadow-[0_2px_0_#1e1611]">
            {t.shop}
          </span>
          {nearNode === 'shop' && !modalStage && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenShop();
              }}
              className="vintage-btn mt-1.5 bg-[#2a9c6d] text-[#fff8e6] px-3.5 py-1 rounded-lg font-display text-xs sm:text-sm animate-bounce cursor-pointer whitespace-nowrap"
            >
              {t.enter} [E]
            </button>
          )}
        </div>

        {/* Walking Hero Avatar Pip on the map! */}
        <div
          style={{
            left: `${playerPos.x}%`,
            top: `${playerPos.y}%`,
            transform: `translate(-50%, -82%) scaleX(${facing})`,
          }}
          className={`absolute z-20 pointer-events-none transition-transform duration-75 ${
            isMoving ? 'animate-bounce' : ''
          }`}
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow-[0_5px_4px_rgba(0,0,0,0.55)]">
            <CanvasPortrait subject="hero" width={90} height={90} className="w-full h-full" />
          </div>
        </div>

        {/* Mobile / Tablet Virtual Joystick for walking around the Isles! */}
        {!modalStage && showTouchJoystick && (
          <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div
              ref={stickRef}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                stickPtrRef.current = e.pointerId;
                const rect = e.currentTarget.getBoundingClientRect();
                const maxR = 40;
                let dx = e.clientX - (rect.left + rect.width / 2);
                let dy = e.clientY - (rect.top + rect.height / 2);
                const d = Math.hypot(dx, dy);
                if (d > maxR) {
                  dx = (dx / d) * maxR;
                  dy = (dy / d) * maxR;
                }
                setJoyKnob({ x: dx, y: dy });
                joyVecRef.current = { x: dx / maxR, y: dy / maxR };
              }}
              onPointerMove={(e) => {
                if (stickPtrRef.current !== e.pointerId || !stickRef.current) return;
                e.preventDefault();
                const rect = stickRef.current.getBoundingClientRect();
                const maxR = 40;
                let dx = e.clientX - (rect.left + rect.width / 2);
                let dy = e.clientY - (rect.top + rect.height / 2);
                const d = Math.hypot(dx, dy);
                if (d > maxR) {
                  dx = (dx / d) * maxR;
                  dy = (dy / d) * maxR;
                }
                setJoyKnob({ x: dx, y: dy });
                joyVecRef.current = { x: dx / maxR, y: dy / maxR };
              }}
              onPointerUp={() => {
                stickPtrRef.current = null;
                setJoyKnob({ x: 0, y: 0 });
                joyVecRef.current = { x: 0, y: 0 };
              }}
              onPointerCancel={() => {
                stickPtrRef.current = null;
                setJoyKnob({ x: 0, y: 0 });
                joyVecRef.current = { x: 0, y: 0 };
              }}
              className="pointer-events-auto touch-none relative w-28 h-28 rounded-full bg-[#1e1611]/40 border-[3px] border-[#f5e6c8]/75 flex items-center justify-center"
            >
              <div
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
                className="w-12 h-12 rounded-full bg-[#f5e6c8]/92 border-[3px] border-[#1e1611] shadow-[0_3px_0_#1e1611]"
              />
            </div>

            {nearNode && (
              <button
                type="button"
                onClick={() => {
                  if (nearNode === 'shop') onOpenShop();
                  else setModalStage(nearNode);
                }}
                className="pointer-events-auto vintage-btn bg-[#c93e2e] text-[#fff6df] px-5 py-3 rounded-full font-display text-sm cursor-pointer shadow-[0_4px_0_#1e1611]"
              >
                {t.enter}
              </button>
            )}
          </div>
        )}

        {/* Quiet walk tip at bottom (desktop) */}
        {!modalStage && !showTouchJoystick && (
          <div className="fixed bottom-3 inset-x-0 flex justify-center pointer-events-none px-4 z-20">
            <div className="bg-[#1e1611]/75 text-[#f7ebd0] border-2 border-[#f5e6c8]/50 px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-medium text-center">
              {t.walkHint}
            </div>
          </div>
        )}
      </div>

      {/* Boss / Stage Difficulty Selection Modal (after walking up & pressing ENTER) */}
      {modalStage && selectedMeta && (
        <div className="fixed inset-0 z-50 bg-[#140d09]/72 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="vintage-card w-full max-w-md rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="w-20 h-20 rounded-xl bg-[#2a1f18] border-[3px] border-[#1e1611] overflow-hidden shrink-0">
                <CanvasPortrait subject={modalStage} width={120} height={120} className="w-full h-full" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#7a502d]">
                  {selectedMeta.subtitle[language]}
                </div>
                <h2 className="font-display text-2xl text-[#1e1611] leading-tight">
                  {selectedMeta.name[language]}
                </h2>
                <div className="text-xs font-bold text-[#5e4229] mt-0.5">
                  {selectedRec?.cleared
                    ? `${t.bestRank}: ${selectedRec.bestRank}`
                    : t.notCleared}
                </div>
              </div>
              <button
                onClick={() => setModalStage(null)}
                className="vintage-btn bg-[#f8eed8] p-1.5 rounded-lg cursor-pointer"
                aria-label={t.back}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#3d2b1f]">{selectedMeta.desc[language]}</p>

            {/* Difficulty Selection */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#66462b]">
                {t.difficulty}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['simple', 'regular', 'expert'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`py-2 px-2 rounded-lg border-2 border-[#1e1611] text-xs font-bold cursor-pointer ${
                      difficulty === d
                        ? 'bg-[#c93e2e] text-[#fff6df] shadow-[0_2px_0_#1e1611]'
                        : 'bg-[#f8eed8] text-[#1e1611]'
                    }`}
                  >
                    {DIFFICULTY_INFO[d].label[language]}
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-[#5e4229] font-medium">
                {DIFFICULTY_INFO[difficulty].desc[language]}
              </div>
            </div>

            <button
              onClick={() => {
                const sid = modalStage;
                setModalStage(null);
                onSelectStage(sid, difficulty);
              }}
              className="vintage-btn w-full bg-[#c93e2e] hover:bg-[#d84836] text-[#fff6df] font-display text-xl py-2.5 px-6 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{selectedMeta.isBonus ? t.practice : t.fight}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
