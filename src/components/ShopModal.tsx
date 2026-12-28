import { useEffect, useRef, useState } from 'react';
import { Coins, Check, X, Sparkles, Shield, Flame } from 'lucide-react';
import {
  CHARMS,
  CharmId,
  I18N,
  Language,
  SaveProgress,
  WEAPONS,
  WeaponId,
} from '../game/types';

interface Props {
  language: Language;
  progress: SaveProgress;
  onBuyWeapon: (id: WeaponId, price: number) => void;
  onEquipWeapon: (id: WeaponId) => void;
  onBuyCharm: (id: Exclude<CharmId, 'none'>, price: number) => void;
  onEquipCharm: (id: CharmId) => void;
  onOpenEquipCard?: () => void;
  onClose: () => void;
}

type SlotCategory = 'weapon' | 'charm';
type SlotAnim = 'idle' | 'falling' | 'entering';

interface ShopItem {
  category: SlotCategory;
  id: WeaponId | Exclude<CharmId, 'none'>;
  price: number;
  color: string;
  name: Record<Language, string>;
  desc: Record<Language, string>;
}

// Strict alternating counter layout requested by user:
// 1: Weapon, 2: Ability (Charm), 3: Weapon, 4: Ability (Charm), 5: Weapon
const SLOT_LAYOUT: SlotCategory[] = ['weapon', 'charm', 'weapon', 'charm', 'weapon'];

function PotionBottleSvg({
  item,
  shapeIndex,
  selected,
}: {
  item: ShopItem;
  shapeIndex: number;
  selected: boolean;
}) {
  const isWeapon = item.category === 'weapon';
  // Distinct silhouettes per counter slot so every potion feels hand-drawn & unique
  const bottleShape = shapeIndex % 5;

  return (
    <svg
      viewBox="0 0 88 118"
      className={`w-[66px] h-[88px] sm:w-[82px] sm:h-[110px] drop-shadow-[0_6px_0_rgba(24,14,8,0.55)] transition-transform duration-150 ${
        selected ? 'scale-108' : 'group-hover:scale-105'
      }`}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={`glow-${item.id}`} cx="50%" cy="62%" r="55%">
          <stop offset="0%" stopColor={item.color} stopOpacity="0.65" />
          <stop offset="100%" stopColor={item.color} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`clip-${item.id}-${shapeIndex}`}>
          {bottleShape === 0 && <circle cx="44" cy="70" r="28" />}
          {bottleShape === 1 && <path d="M44 36 L72 68 L44 102 L16 68 Z" />}
          {bottleShape === 2 && <path d="M35 38 L53 38 L74 92 Q74 100 64 100 L24 100 Q14 100 14 92 Z" />}
          {bottleShape === 3 && <rect x="19" y="42" width="50" height="56" rx="12" />}
          {bottleShape === 4 && <ellipse cx="44" cy="70" rx="22" ry="30" />}
        </clipPath>
      </defs>

      {/* Soft potion aura */}
      <circle cx="44" cy="68" r={selected ? 46 : 38} fill={`url(#glow-${item.id})`} />

      {/* Cork stopper */}
      <rect
        x="35"
        y="12"
        width="18"
        height="14"
        rx="3"
        fill="#a8703b"
        stroke="#1e1611"
        strokeWidth="3.5"
      />
      <line x1="38" y1="16" x2="50" y2="16" stroke="#c89259" strokeWidth="2" />

      {/* Glass neck */}
      <rect
        x="33"
        y="24"
        width="22"
        height="17"
        rx="2"
        fill="#e9f5f8"
        fillOpacity="0.72"
        stroke="#1e1611"
        strokeWidth="3.5"
      />
      {/* Neck lip */}
      <rect
        x="29"
        y="22"
        width="30"
        height="6"
        rx="3"
        fill="#f7fcff"
        stroke="#1e1611"
        strokeWidth="3"
      />

      {/* Bottle outer glass body */}
      {bottleShape === 0 && (
        <circle
          cx="44"
          cy="70"
          r="29"
          fill="#edf8fa"
          fillOpacity="0.58"
          stroke="#1e1611"
          strokeWidth="4"
        />
      )}
      {bottleShape === 1 && (
        <path
          d="M44 35 L73 68 L44 103 L15 68 Z"
          fill="#edf8fa"
          fillOpacity="0.58"
          stroke="#1e1611"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {bottleShape === 2 && (
        <path
          d="M34 38 L54 38 L75 93 Q75 101 64 101 L24 101 Q13 101 13 93 Z"
          fill="#edf8fa"
          fillOpacity="0.58"
          stroke="#1e1611"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {bottleShape === 3 && (
        <rect
          x="18"
          y="41"
          width="52"
          height="58"
          rx="13"
          fill="#edf8fa"
          fillOpacity="0.58"
          stroke="#1e1611"
          strokeWidth="4"
        />
      )}
      {bottleShape === 4 && (
        <ellipse
          cx="44"
          cy="70"
          rx="23"
          ry="31"
          fill="#edf8fa"
          fillOpacity="0.58"
          stroke="#1e1611"
          strokeWidth="4"
        />
      )}

      {/* Glowing liquid clipped inside the flask */}
      <g clipPath={`url(#clip-${item.id}-${shapeIndex})`}>
        <rect x="8" y="56" width="72" height="52" fill={item.color} />
        {/* Wavy meniscus surface */}
        <ellipse cx="44" cy="56" rx="34" ry="6" fill="#ffffff" fillOpacity="0.34" />
        {/* Lighter center sheen */}
        <ellipse cx="36" cy="76" rx="12" ry="18" fill="#ffffff" fillOpacity="0.2" />
        {/* Rising bubbles */}
        <circle
          cx="34"
          cy="86"
          r="4"
          fill="#ffffff"
          fillOpacity="0.7"
          className="animate-potion-bubble"
        />
        <circle
          cx="52"
          cy="90"
          r="3"
          fill="#ffffff"
          fillOpacity="0.65"
          className="animate-potion-bubble"
          style={{ animationDelay: '0.85s' }}
        />
        <circle
          cx="43"
          cy="82"
          r="2.6"
          fill="#ffffff"
          fillOpacity="0.6"
          className="animate-potion-bubble"
          style={{ animationDelay: '1.45s' }}
        />
      </g>

      {/* Glass crisp outline redraw on top */}
      {bottleShape === 0 && (
        <circle cx="44" cy="70" r="29" fill="none" stroke="#1e1611" strokeWidth="4" />
      )}
      {bottleShape === 1 && (
        <path
          d="M44 35 L73 68 L44 103 L15 68 Z"
          fill="none"
          stroke="#1e1611"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {bottleShape === 2 && (
        <path
          d="M34 38 L54 38 L75 93 Q75 101 64 101 L24 101 Q13 101 13 93 Z"
          fill="none"
          stroke="#1e1611"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {bottleShape === 3 && (
        <rect
          x="18"
          y="41"
          width="52"
          height="58"
          rx="13"
          fill="none"
          stroke="#1e1611"
          strokeWidth="4"
        />
      )}
      {bottleShape === 4 && (
        <ellipse
          cx="44"
          cy="70"
          rx="23"
          ry="31"
          fill="none"
          stroke="#1e1611"
          strokeWidth="4"
        />
      )}

      {/* White cartoon glass reflection highlight */}
      <path
        d={bottleShape === 1 ? 'M32 54 L26 66' : 'M28 56 Q26 66 29 76'}
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />

      {/* Tiny emblem badge on bottle belly */}
      <circle cx="44" cy="76" r="10.5" fill="#fff6e0" stroke="#1e1611" strokeWidth="2.4" />
      {isWeapon ? (
        <path
          d="M44 69 L46 74 L51 74.5 L47 78 L48 83 L44 80 L40 83 L41 78 L37 74.5 L42 74 Z"
          fill={item.color}
          stroke="#1e1611"
          strokeWidth="1.2"
        />
      ) : (
        <path
          d="M44 82 C37 77 37 70 41.5 70 C43.2 70 44 71.5 44 71.5 C44 71.5 44.8 70 46.5 70 C51 70 51 77 44 82 Z"
          fill={item.color}
          stroke="#1e1611"
          strokeWidth="1.2"
        />
      )}

      {/* Twine + hanging price tag */}
      <line x1="54" y1="31" x2="67" y2="41" stroke="#c89e64" strokeWidth="2.2" />
      <g transform="translate(56, 36) rotate(12)">
        <rect
          x="0"
          y="0"
          width="27"
          height="17"
          rx="3"
          fill="#ffefbd"
          stroke="#1e1611"
          strokeWidth="2.2"
        />
        <text
          x="13.5"
          y="12.2"
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="800"
          fill="#1e1611"
        >
          {item.price}¢
        </text>
      </g>
    </svg>
  );
}

export function ShopModal({
  language,
  progress,
  onBuyWeapon,
  onEquipWeapon,
  onBuyCharm,
  onEquipCharm,
  onOpenEquipCard,
  onClose,
}: Props) {
  const t = I18N[language];

  // Build initial 5-slot display + separate reserve queues for Weapons & Charms on mount
  const initDisplay = () => {
    const unboughtWeapons: ShopItem[] = WEAPONS.filter(
      (w) => w.price > 0 && !progress.ownedWeapons.includes(w.id)
    ).map((w) => ({ category: 'weapon', ...w }));

    const unboughtCharms: ShopItem[] = CHARMS.filter(
      (c) => !progress.ownedCharms.includes(c.id)
    ).map((c) => ({ category: 'charm', ...c }));

    const initialSlots: (ShopItem | null)[] = SLOT_LAYOUT.map((cat) => {
      if (cat === 'weapon') return unboughtWeapons.shift() ?? null;
      return unboughtCharms.shift() ?? null;
    });

    return {
      slots: initialSlots,
      weaponQueue: unboughtWeapons,
      charmQueue: unboughtCharms,
    };
  };

  const [shopState, setShopState] = useState(initDisplay);
  const [slotAnims, setSlotAnims] = useState<SlotAnim[]>(['idle', 'idle', 'idle', 'idle', 'idle']);
  const [selectedSlot, setSelectedSlot] = useState<number>(() => {
    const idx = shopState.slots.findIndex((s) => s !== null);
    return idx >= 0 ? idx : 0;
  });
  const [showInventory, setShowInventory] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleBuySlot = (slotIdx: number) => {
    const item = shopState.slots[slotIdx];
    if (!item || slotAnims[slotIdx] !== 'idle') return;
    if (progress.coins < item.price) return;

    // 1. Trigger purchase immediately so coins & ownership update cleanly
    if (item.category === 'weapon') {
      onBuyWeapon(item.id as WeaponId, item.price);
    } else {
      onBuyCharm(item.id as Exclude<CharmId, 'none'>, item.price);
    }

    // 2. Start falling-down animation on the bought bottle
    setSlotAnims((prev) => prev.map((a, i) => (i === slotIdx ? 'falling' : a)));

    // 3. After bottle falls off shelf, slide the next reserve potion smoothly from above (if any)
    const swapTimer = window.setTimeout(() => {
      setShopState((prev) => {
        const nextSlots = [...prev.slots];
        const nextWeaponQ = [...prev.weaponQueue];
        const nextCharmQ = [...prev.charmQueue];

        if (item.category === 'weapon') {
          nextSlots[slotIdx] = nextWeaponQ.shift() ?? null;
        } else {
          nextSlots[slotIdx] = nextCharmQ.shift() ?? null;
        }

        return {
          slots: nextSlots,
          weaponQueue: nextWeaponQ,
          charmQueue: nextCharmQ,
        };
      });

      setSlotAnims((prev) => prev.map((a, i) => (i === slotIdx ? 'entering' : a)));

      const settleTimer = window.setTimeout(() => {
        setSlotAnims((prev) => prev.map((a, i) => (i === slotIdx ? 'idle' : a)));
      }, 600);
      timersRef.current.push(settleTimer);
    }, 430);

    timersRef.current.push(swapTimer);
  };

  const activeItem = shopState.slots[selectedSlot];
  const activeAnim = slotAnims[selectedSlot];
  const canBuyActive = Boolean(
    activeItem && activeAnim === 'idle' && progress.coins >= activeItem.price
  );
  const reserveCount = shopState.weaponQueue.length + shopState.charmQueue.length;

  return (
    <div className="fixed inset-0 z-50 bg-[#120b07]/84 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-4xl rounded-2xl border-[4px] border-[#1e1611] shadow-[0_10px_0_#1e1611,0_24px_48px_rgba(0,0,0,0.7)] overflow-hidden flex flex-col max-h-[94vh] bg-[#2a1810]">
        {/* Top Wooden Shop Header + Scalloped Awning */}
        <div
          className="relative px-4 sm:px-6 pt-3 pb-3.5 border-b-[4px] border-[#1e1611] flex items-center justify-between gap-3"
          style={{
            background:
              'repeating-linear-gradient(90deg, #8e2720 0px, #8e2720 38px, #f2e1bc 38px, #f2e1bc 76px)',
          }}
        >
          <div className="bg-[#f8ead0] border-[3px] border-[#1e1611] shadow-[0_3px_0_#1e1611] rounded-xl px-3.5 py-1.5 flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#c97e1c] shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-2xl text-[#1e1611] leading-none">
                {language === 'ru' ? 'ЛАВКА ЗЕЛИЙ' : 'POTION COUNTER'}
              </h2>
              <p className="text-[10px] sm:text-[11px] font-bold text-[#6d4528] mt-0.5 leading-tight">
                {reserveCount > 0
                  ? language === 'ru'
                    ? `На прилавке 5 зелий · В запасе: ${reserveCount}`
                    : `5 on counter · In reserve: ${reserveCount}`
                  : language === 'ru'
                    ? 'Последние зелья на витрине!'
                    : 'Final potions on display!'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-[#ffe078] border-[3px] border-[#1e1611] shadow-[0_3px_0_#1e1611] rounded-xl px-3 py-1.5 font-display text-base sm:text-lg text-[#1e1611] tabular-nums">
              <Coins className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>{progress.coins}</span>
            </div>
            <button
              onClick={onClose}
              className="vintage-btn bg-[#f8ead0] text-[#1e1611] p-2 rounded-xl cursor-pointer"
              aria-label={t.back}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Empty Cozy Wooden Apothecary Interior & Counter (NO Shopkeeper!) */}
        <div
          className="relative flex-1 overflow-hidden flex flex-col justify-end min-h-[250px] sm:min-h-[300px]"
          style={{
            background:
              'radial-gradient(circle at 50% 22%, #6d4126 0%, #442616 55%, #26140c 100%)',
          }}
        >
          {/* Decorative wooden wall slats */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, transparent 0px, transparent 58px, #120905 58px, #120905 62px)',
            }}
          />

          {/* Hanging warm brass lamp casting golden spotlight */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
            <div className="w-1 h-5 bg-[#1e1611]" />
            <div className="w-16 h-5 rounded-t-full bg-[#c99539] border-[2.5px] border-[#1e1611]" />
            <div className="w-6 h-2.5 rounded-b-full bg-[#fff3b0] shadow-[0_0_32px_18px_rgba(255,216,120,0.45)]" />
          </div>

          {/* Faint upper empty background shelf with reserve indicators (purely atmospheric) */}
          <div className="relative mx-6 sm:mx-16 mt-9 mb-2 h-3 rounded bg-[#361d11] border-[2px] border-[#1e1611] shadow-[0_5px_12px_rgba(0,0,0,0.5)] flex items-center justify-around px-4">
            {shopState.weaponQueue.length > 0 && (
              <div className="absolute -top-6 left-1/5 -translate-x-1/2 flex items-center gap-1 bg-[#2a170e]/90 border-2 border-[#a87842] rounded-md px-2 py-0.5 text-[10px] font-bold text-[#ffd996]">
                <Flame className="w-3 h-3 text-[#d786ff]" />
                <span>
                  {language === 'ru'
                    ? `+${shopState.weaponQueue.length} оружие в запасе`
                    : `+${shopState.weaponQueue.length} weapon waiting`}
                </span>
              </div>
            )}
            {shopState.charmQueue.length > 0 && (
              <div className="absolute -top-6 right-1/5 translate-x-1/2 flex items-center gap-1 bg-[#2a170e]/90 border-2 border-[#a87842] rounded-md px-2 py-0.5 text-[10px] font-bold text-[#ffd996]">
                <Shield className="w-3 h-3 text-[#e0aa65]" />
                <span>
                  {language === 'ru'
                    ? `+${shopState.charmQueue.length} способн. в запасе`
                    : `+${shopState.charmQueue.length} ability waiting`}
                </span>
              </div>
            )}
          </div>

          {/* 5 ALTERNATING POTIONS STANDING ON THE EMPTY WOODEN COUNTER */}
          <div className="relative z-10 grid grid-cols-5 gap-1 sm:gap-3 px-2 sm:px-6 items-end pt-4 pb-1">
            {SLOT_LAYOUT.map((category, idx) => {
              const item = shopState.slots[idx];
              const anim = slotAnims[idx];
              const isSelected = selectedSlot === idx;
              const isWeapon = category === 'weapon';
              const animClass =
                anim === 'falling'
                  ? 'animate-potion-fall pointer-events-none'
                  : anim === 'entering'
                    ? 'animate-potion-drop-in'
                    : '';

              return (
                <button
                  key={`${idx}-${item?.id ?? 'empty'}`}
                  type="button"
                  onClick={() => {
                    if (!item) return;
                    if (isSelected && progress.coins >= item.price && anim === 'idle') {
                      handleBuySlot(idx);
                    } else {
                      setSelectedSlot(idx);
                    }
                  }}
                  className="group relative flex flex-col items-center justify-end h-[126px] sm:h-[152px] focus:outline-none cursor-pointer"
                >
                  {/* Selected warm spotlight ring beneath bottle */}
                  {item && isSelected && (
                    <div
                      className="absolute bottom-1 w-14 sm:w-20 h-4 rounded-full blur-[3px] opacity-85 pointer-events-none"
                      style={{ backgroundColor: item.color }}
                    />
                  )}

                  {/* Wooden coaster under each slot */}
                  <div className="absolute bottom-0 w-12 sm:w-[74px] h-3 rounded-full bg-[#311b10] border-2 border-[#1e1611] shadow-[inset_0_2px_3px_rgba(0,0,0,0.65)]" />

                  {item ? (
                    <div className={`relative z-10 mb-1.5 ${animClass}`}>
                      <div
                        className={anim === 'idle' ? 'animate-potion-bob' : ''}
                        style={{ animationDelay: `${idx * 0.4}s` }}
                      >
                        <PotionBottleSvg
                          item={item}
                          shapeIndex={idx}
                          selected={isSelected}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-10 mb-5 flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-dashed border-[#d9b88c]/55 bg-[#24130b]/45 opacity-75">
                      <span className="font-display text-2xl sm:text-3xl text-[#e7cda1]/80 leading-none">
                        ?
                      </span>
                    </div>
                  )}

                  {/* Tiny slot category hint floating cleanly on hover/selection */}
                  <span
                    className={`sr-only`}
                  >
                    {idx + 1}: {isWeapon ? t.weapons : t.charms}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Thick Oak Counter Front Edge with numbered slots 1..5 */}
          <div
            className="relative z-20 border-t-[4px] border-[#1e1611] shadow-[0_-4px_12px_rgba(0,0,0,0.4)]"
            style={{
              background: 'linear-gradient(180deg, #8b562e 0%, #643a1d 32%, #472712 100%)',
            }}
          >
            {/* Top wood plank highlight */}
            <div className="h-2 bg-[#a86e3e]/60 border-b-2 border-[#1e1611]/50" />
            <div className="grid grid-cols-5 gap-1 sm:gap-3 px-2 sm:px-6 py-2">
              {SLOT_LAYOUT.map((category, idx) => {
                const isWeapon = category === 'weapon';
                const isSelected = selectedSlot === idx;
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center rounded-md border-[2px] px-1 py-0.5 transition-colors ${
                      isSelected
                        ? 'bg-[#ffe49e] border-[#1e1611] text-[#1e1611]'
                        : 'bg-[#361d10]/80 border-[#1e1611] text-[#edd3a8]'
                    }`}
                  >
                    <span className="font-display text-[10px] sm:text-xs leading-tight">
                      {idx + 1}. {isWeapon ? (language === 'ru' ? 'ОРУЖИЕ' : 'WEAPON') : language === 'ru' ? 'СПОСОБН.' : 'ABILITY'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Parchment Details & Buy Bar + Owned Inventory Drawer */}
        <div className="bg-[#f4e4c4] border-t-[4px] border-[#1e1611] p-3 sm:p-4 flex flex-col gap-3">
          {!showInventory ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {activeItem ? (
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className="w-10 h-10 rounded-full border-[3px] border-[#1e1611] shadow-[0_2px_0_#1e1611] shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: activeItem.color }}
                  >
                    {activeItem.category === 'weapon' ? (
                      <Flame className="w-5 h-5 text-[#fff6df]" />
                    ) : (
                      <Shield className="w-5 h-5 text-[#fff6df]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display text-lg text-[#1e1611] leading-none">
                        {activeItem.name[language]}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#e2c693] border border-[#1e1611] text-[#4a321c]">
                        {activeItem.category === 'weapon'
                          ? language === 'ru'
                            ? 'Оружие'
                            : 'Weapon'
                          : language === 'ru'
                            ? 'Способность'
                            : 'Ability'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4e3622] mt-0.5 leading-snug">
                      {activeItem.desc[language]}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-sm font-bold text-[#6e4c2e] flex-1">
                  {language === 'ru'
                    ? 'Все зелья из этого слота раскуплены! Выберите другой флакон или откройте полку снаряжения.'
                    : 'All potions in this slot are sold out! Pick another bottle or check your owned gear.'}
                </div>
              )}

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenEquipCard) onOpenEquipCard();
                    else setShowInventory(true);
                  }}
                  className="vintage-btn bg-[#c9674e] text-[#fff6df] px-3 py-2 rounded-xl font-display text-xs sm:text-sm cursor-pointer"
                >
                  {language === 'ru' ? 'КАРТА ГЕРОЯ' : 'EQUIP CARD'}
                </button>
                {activeItem && (
                  <button
                    type="button"
                    disabled={!canBuyActive}
                    onClick={() => handleBuySlot(selectedSlot)}
                    className={`vintage-btn px-4 py-2 rounded-xl font-display text-sm flex items-center gap-1.5 ${
                      canBuyActive
                        ? 'bg-[#c93e2e] text-[#fff6df] cursor-pointer'
                        : 'bg-[#cbb695] text-[#6d5944] opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    <span>
                      {t.buy} · {activeItem.price}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-base text-[#1e1611]">
                  {language === 'ru' ? 'ВАШЕ СНАРЯЖЕНИЕ' : 'YOUR EQUIPPED GEAR'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowInventory(false)}
                  className="vintage-btn bg-[#e6cb99] text-[#1e1611] px-3 py-1 rounded-lg font-display text-xs cursor-pointer"
                >
                  {language === 'ru' ? 'К ПРИЛАВКУ' : 'TO COUNTER'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#6e4526] w-full">
                    {t.weapons}
                  </span>
                  {WEAPONS.filter((w) => progress.ownedWeapons.includes(w.id)).map((w) => {
                    const equipped = progress.equippedWeapon === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onEquipWeapon(w.id)}
                        className={`vintage-btn px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          equipped
                            ? 'bg-[#358559] text-[#fff8e6]'
                            : 'bg-[#fff8e8] text-[#1e1611]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-[#1e1611]"
                          style={{ backgroundColor: w.color }}
                        />
                        <span>{w.name[language]}</span>
                        {equipped && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#6e4526] w-full">
                    {t.charms}
                  </span>
                  {CHARMS.filter((c) => progress.ownedCharms.includes(c.id)).map((c) => {
                    const equipped = progress.equippedCharm === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onEquipCharm(equipped ? 'none' : c.id)}
                        className={`vintage-btn px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          equipped
                            ? 'bg-[#358559] text-[#fff8e6]'
                            : 'bg-[#fff8e8] text-[#1e1611]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded border border-[#1e1611]"
                          style={{ backgroundColor: c.color }}
                        />
                        <span>{c.name[language]}</span>
                        {equipped && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                  {progress.ownedCharms.filter((id) => id !== 'none').length === 0 && (
                    <span className="text-xs text-[#705337]">
                      {language === 'ru' ? 'Пока нет купленных способностей' : 'No abilities bought yet'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
