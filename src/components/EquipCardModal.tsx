import { useState } from 'react';
import { Check, ClipboardList, Crosshair, Heart, X } from 'lucide-react';
import {
  CHARMS,
  CharmId,
  Language,
  STAGES,
  SaveProgress,
  SuperArtId,
  WEAPONS,
  WeaponId,
  getFlagColor,
} from '../game/types';
import { CanvasPortrait } from './CanvasPortrait';

interface Props {
  language: Language;
  progress: SaveProgress;
  isCoop?: boolean;
  onEquipWeaponA: (id: WeaponId) => void;
  onEquipWeaponB: (id: WeaponId) => void;
  onEquipCharm: (id: CharmId) => void;
  onEquipSuper: (id: SuperArtId) => void;
  onClose: () => void;
}

type CardTab = 'none' | 'shotA' | 'shotB' | 'super' | 'charm' | 'list';

export function EquipCardModal({
  language,
  progress,
  isCoop,
  onEquipWeaponA,
  onEquipWeaponB,
  onEquipCharm,
  onEquipSuper,
  onClose,
}: Props) {
  const [tab, setTab] = useState<CardTab>('none');

  const wepA = WEAPONS.find((w) => w.id === progress.equippedWeapon) ?? WEAPONS[0];
  const wepB =
    WEAPONS.find((w) => w.id === (progress.equippedWeaponB ?? progress.equippedWeapon)) ?? wepA;
  const charm = CHARMS.find((c) => c.id === progress.equippedCharm);
  const superNum =
    progress.equippedSuper === 'beam' ? 'I' : progress.equippedSuper === 'shield' ? 'II' : '?';

  const ownedWeapons = WEAPONS.filter((w) => progress.ownedWeapons.includes(w.id));
  const ownedCharms = CHARMS.filter((c) => progress.ownedCharms.includes(c.id));
  const hasShotB = ownedWeapons.length > 1;

  return (
    <div className="fixed inset-0 z-50 bg-[#120b07]/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      {/* Vintage Terracotta Cardboard EQUIP CARD inspired by user's attached reference */}
      <div
        className="relative w-full max-w-[430px] rounded-xl border-[4px] border-[#1e1611] shadow-[0_12px_0_#1e1611,0_26px_52px_rgba(0,0,0,0.75)] overflow-hidden select-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, #d9765c 0%, #c15e45 64%, #9e4731 100%)',
        }}
      >
        {/* Subtle vintage cardboard edge crease line & paper grain */}
        <div
          className="absolute inset-0 pointer-events-none opacity-15"
          style={{
            backgroundImage:
              'repeating-radial-gradient(circle at 20% 30%, #f5e2c0 0px, transparent 2px, transparent 5px)',
          }}
        />
        <div className="absolute right-4 inset-y-0 w-[2px] bg-[#6e2d1d]/35 pointer-events-none" />

        {/* Close X */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-[#f5e4c3] border-2 border-[#1e1611] text-[#1e1611] flex items-center justify-center cursor-pointer hover:brightness-105"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Card Header — Script Name + EQUIP CARD + 1P Stamp */}
        <div className="relative z-10 px-5 pt-4 pb-1 flex items-end justify-between pr-12">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="font-editorial italic font-bold text-3xl sm:text-[34px] text-[#f4d27e] drop-shadow-[0_2px_0_#592517] leading-none">
              Pip
            </span>
            <span className="font-display text-xs sm:text-sm tracking-[0.14em] text-[#5b1d12] uppercase">
              {language === 'ru' ? 'КАРТА ГЕРОЯ' : 'EQUIP CARD'}
            </span>
          </div>
          <div className="border-x-[2px] border-[#5b1d12]/65 px-2 leading-none font-display text-2xl sm:text-3xl text-[#5b1d12]">
            {isCoop ? '2P' : '1P'}
          </div>
        </div>

        {/* Center Large Circular Taupe Medallion with Live Animated Pip Hero! */}
        <div className="relative z-10 flex items-center justify-center my-3 sm:my-4">
          <div
            className="w-[238px] h-[238px] sm:w-[262px] sm:h-[262px] rounded-full border-[5px] border-[#3d251b] shadow-[inset_0_4px_14px_rgba(0,0,0,0.28),0_4px_0_rgba(61,37,27,0.45)] flex items-center justify-center overflow-hidden"
            style={{
              background: 'radial-gradient(circle at 46% 36%, #bcb098 0%, #9b8f79 72%, #857a65 100%)',
            }}
          >
            <CanvasPortrait
              subject="hero"
              width={250}
              height={250}
              className="w-[215px] h-[215px] sm:w-[238px] sm:h-[238px] drop-shadow-[0_6px_0_rgba(30,22,17,0.25)]"
            />
          </div>

          {/* Sliding Parchment Sub-Picker Drawer directly over card when a bottom slot is tapped */}
          {tab !== 'none' && (
            <div className="absolute inset-x-3 bottom-0 top-2 rounded-xl bg-[#f5e6c8]/96 border-[3.5px] border-[#1e1611] shadow-[0_6px_0_#1e1611] p-3 flex flex-col gap-2 overflow-y-auto">
              <div className="flex items-center justify-between border-b-2 border-[#1e1611]/20 pb-1.5">
                <span className="font-display text-sm sm:text-base text-[#1e1611]">
                  {tab === 'shotA'
                    ? 'SHOT-A · ' + (language === 'ru' ? 'Основное' : 'Primary')
                    : tab === 'shotB'
                    ? 'SHOT-B · ' + (language === 'ru' ? 'Второе (Tab)' : 'Secondary (Tab)')
                    : tab === 'super'
                    ? language === 'ru'
                      ? 'СУПЕР-АРТ'
                      : 'SUPER ART'
                    : tab === 'charm'
                    ? language === 'ru'
                      ? 'СПОСОБНОСТЬ / АМУЛЕТ'
                      : 'CHARM / ABILITY'
                    : language === 'ru'
                    ? 'СПИСОК КОНТРАКТОВ'
                    : 'CHECKLIST'}
                </span>
                <button
                  type="button"
                  onClick={() => setTab('none')}
                  className="text-xs font-bold px-2 py-0.5 rounded bg-[#dfd0ae] border border-[#1e1611] cursor-pointer"
                >
                  {language === 'ru' ? 'Готово' : 'Done'}
                </button>
              </div>

              {(tab === 'shotA' || tab === 'shotB') && (
                <div className="flex flex-col gap-1.5">
                  {ownedWeapons.map((w) => {
                    const equipped =
                      tab === 'shotA'
                        ? progress.equippedWeapon === w.id
                        : (progress.equippedWeaponB ?? progress.equippedWeapon) === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          if (tab === 'shotA') onEquipWeaponA(w.id);
                          else onEquipWeaponB(w.id);
                        }}
                        className={`vintage-btn rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer ${
                          equipped ? 'bg-[#ffe18c]' : 'bg-[#fff8e8]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-5 h-5 rounded-full border-2 border-[#1e1611] shrink-0"
                            style={{ backgroundColor: w.color }}
                          />
                          <div className="min-w-0">
                            <div className="font-display text-sm text-[#1e1611] leading-tight">
                              {w.name[language]}
                            </div>
                            <div className="text-[10px] text-[#5e4229] truncate">
                              {w.desc[language]}
                            </div>
                          </div>
                        </div>
                        {equipped && <Check className="w-4 h-4 text-[#2b7a4b] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'super' && (
                <div className="flex flex-col gap-1.5">
                  {([
                    {
                      id: 'none' as SuperArtId,
                      num: '—',
                      name: { ru: 'Обычный EX-заряд', en: 'Classic EX Blast' },
                      unlocked: true,
                    },
                    {
                      id: 'beam' as SuperArtId,
                      num: 'I',
                      name: { ru: 'Супер-Луч (Мавзолей I)', en: 'Super Beam (Mausoleum I)' },
                      unlocked: progress.unlockedSupers.includes('beam'),
                    },
                    {
                      id: 'shield' as SuperArtId,
                      num: 'II',
                      name: { ru: 'Супер-Щит (Мавзолей II)', en: 'Super Shield (Mausoleum II)' },
                      unlocked: progress.unlockedSupers.includes('shield'),
                    },
                  ]).map((s) => {
                    const equipped = progress.equippedSuper === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!s.unlocked}
                        onClick={() => onEquipSuper(s.id)}
                        className={`vintage-btn rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-left ${
                          !s.unlocked
                            ? 'bg-[#dfd2b8] opacity-60 cursor-not-allowed'
                            : equipped
                            ? 'bg-[#ffe18c] cursor-pointer'
                            : 'bg-[#fff8e8] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-full border-2 border-[#1e1611] bg-[#7c7b67] text-[#fff6df] font-display text-sm flex items-center justify-center">
                            {s.unlocked ? s.num : '?'}
                          </span>
                          <span className="font-display text-xs sm:text-sm text-[#1e1611]">
                            {s.name[language]}
                          </span>
                        </div>
                        {equipped && <Check className="w-4 h-4 text-[#2b7a4b]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'charm' && (
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => onEquipCharm('none')}
                    className={`vintage-btn rounded-lg px-2.5 py-2 flex items-center justify-between text-left cursor-pointer ${
                      progress.equippedCharm === 'none' ? 'bg-[#ffe18c]' : 'bg-[#fff8e8]'
                    }`}
                  >
                    <span className="font-display text-sm text-[#1e1611]">
                      {language === 'ru' ? 'Без амулета' : 'No Charm'}
                    </span>
                    {progress.equippedCharm === 'none' && <Check className="w-4 h-4 text-[#2b7a4b]" />}
                  </button>
                  {ownedCharms.map((c) => {
                    const equipped = progress.equippedCharm === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onEquipCharm(c.id)}
                        className={`vintage-btn rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer ${
                          equipped ? 'bg-[#ffe18c]' : 'bg-[#fff8e8]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-5 h-5 rounded border-2 border-[#1e1611] shrink-0"
                            style={{ backgroundColor: c.color }}
                          />
                          <div className="min-w-0">
                            <div className="font-display text-sm text-[#1e1611] leading-tight">
                              {c.name[language]}
                            </div>
                            <div className="text-[10px] text-[#5e4229] truncate">
                              {c.desc[language]}
                            </div>
                          </div>
                        </div>
                        {equipped && <Check className="w-4 h-4 text-[#2b7a4b] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'list' && (
                <div className="flex flex-col gap-1">
                  {STAGES.map((st) => {
                    const rec = progress.stages[st.id];
                    const flag = getFlagColor(rec?.bestRank);
                    return (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#fff8e8]/85 border border-[#1e1611]/35 text-xs"
                      >
                        <span className="font-bold text-[#1e1611] truncate">
                          {st.name[language]}
                        </span>
                        <span className="font-display shrink-0 text-[11px] flex items-center gap-1.5">
                          {rec?.cleared ? (
                            <span
                              className={`px-1.5 py-0.5 rounded border border-[#1e1611] ${
                                flag === 'rainbow'
                                  ? 'bg-[#b35eff] text-[#fff]'
                                  : flag === 'yellow'
                                  ? 'bg-[#f4c63a] text-[#1e1611]'
                                  : 'bg-[#d94136] text-[#fff]'
                              }`}
                            >
                              {rec.bestRank}
                            </span>
                          ) : (
                            <span className="text-[#8a6d4f]">—</span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Exact 5 Circular Stamp Slots: Shot-A | Shot-B | Super | Charm | List */}
        <div className="relative z-10 grid grid-cols-5 gap-1.5 px-3 pb-4 pt-1">
          {[
            {
              key: 'shotA' as CardTab,
              label: 'Shot-A',
              bg: '#3b8c58',
              ring: tab === 'shotA' ? '#ffe57f' : '#f4e6c7',
              node: (
                <div className="relative flex items-center justify-center">
                  <Crosshair className="w-6 h-6 text-[#fff6df]" />
                  <span
                    className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full border border-[#1e1611]"
                    style={{ backgroundColor: wepA.color }}
                  />
                </div>
              ),
            },
            {
              key: 'shotB' as CardTab,
              label: 'Shot-B',
              bg: hasShotB ? '#3a91a6' : '#576870',
              ring: tab === 'shotB' ? '#ffe57f' : '#f4e6c7',
              node: hasShotB ? (
                <div className="relative flex items-center justify-center">
                  <span className="block w-7 h-2.5 rounded-full bg-[#fff6df] border border-[#1e1611]" />
                  <span
                    className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full border border-[#1e1611]"
                    style={{ backgroundColor: wepB.color }}
                  />
                </div>
              ) : (
                <span className="font-display text-2xl text-[#f4e9cf]/85 leading-none">?</span>
              ),
            },
            {
              key: 'super' as CardTab,
              label: 'Super',
              bg: '#7d7a65',
              ring: tab === 'super' ? '#ffe57f' : '#f4e6c7',
              node: (
                <span className={`font-display text-2xl leading-none ${progress.equippedSuper === 'none' ? 'text-[#f4e9cf]/85' : 'text-[#f4e9cf]'}`}>
                  {superNum}
                </span>
              ),
            },
            {
              key: 'charm' as CardTab,
              label: 'Charm',
              bg: charm ? '#be4447' : '#735757',
              ring: tab === 'charm' ? '#ffe57f' : '#f4e6c7',
              node: charm ? (
                <Heart className="w-6 h-6 text-[#fff6df] fill-[#fff6df]" />
              ) : (
                <span className="font-display text-2xl text-[#f4e9cf]/85 leading-none">?</span>
              ),
            },
            {
              key: 'list' as CardTab,
              label: 'List',
              bg: '#232c3d',
              ring: tab === 'list' ? '#ffe57f' : '#f4e6c7',
              node: <ClipboardList className="w-6 h-6 text-[#e4f5be]" />,
            },
          ].map((slot) => (
            <button
              key={slot.key}
              type="button"
              onClick={() => setTab((prev) => (prev === slot.key ? 'none' : slot.key))}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <div
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-[4px] shadow-[0_3px_0_#1e1611] flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95"
                style={{
                  backgroundColor: slot.bg,
                  borderColor: slot.ring,
                }}
              >
                {slot.node}
              </div>
              <span className="font-editorial font-bold text-xs text-[#2b140d] leading-none">
                {slot.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
