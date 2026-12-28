import { useState } from 'react';
import { Award, Coins, Trash2, X, Play } from 'lucide-react';
import { getAllSlotsSummary } from '../game/storage';
import { Language, SaveSlotId } from '../game/types';

interface Props {
  language: Language;
  activeSlot: SaveSlotId;
  onSelectSlot: (slot: SaveSlotId) => void;
  onDeleteSlot: (slot: SaveSlotId) => void;
  onClose: () => void;
}

export function SaveSlotsModal({
  language,
  activeSlot,
  onSelectSlot,
  onDeleteSlot,
  onClose,
}: Props) {
  const [confirmDel, setConfirmDel] = useState<SaveSlotId | null>(null);
  const summaries = getAllSlotsSummary();

  return (
    <div className="fixed inset-0 z-50 bg-[#120b07]/82 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="vintage-card w-full max-w-lg rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#1e1611]/20 pb-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[#1e1611]">
              {language === 'ru' ? 'ВЫБОР СОХРАНЕНИЯ' : 'SELECT SAVE SLOT'}
            </h2>
            <p className="text-xs sm:text-sm text-[#5d422a] font-medium">
              {language === 'ru'
                ? '3 независимых слота: A, B и C'
                : '3 independent save files: A, B & C'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="vintage-btn bg-[#f8eed8] p-1.5 rounded-xl cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {summaries.map((s) => {
            const isActive = s.slot === activeSlot;
            return (
              <div
                key={s.slot}
                className={`rounded-xl border-[3px] border-[#1e1611] shadow-[0_4px_0_#1e1611] p-3.5 flex items-center justify-between gap-3 transition-colors ${
                  isActive ? 'bg-[#ffe8a6]' : 'bg-[#fff7e5]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl border-[3px] border-[#1e1611] font-display text-2xl flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-[#c93e2e] text-[#fff6df]'
                        : 'bg-[#e6cea0] text-[#1e1611]'
                    }`}
                  >
                    {s.slot}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg text-[#1e1611] flex items-center gap-2">
                      <span>
                        {language === 'ru' ? `СОХРАНЕНИЕ ${s.slot}` : `SAVE SLOT ${s.slot}`}
                      </span>
                      {s.hasData && (
                        <span className="text-xs font-bold bg-[#358559] text-[#fff6df] border border-[#1e1611] rounded px-1.5 py-0.5 tabular-nums">
                          {s.percent}%
                        </span>
                      )}
                    </div>
                    {s.hasData ? (
                      <div className="flex items-center gap-3 text-xs font-bold text-[#5e4228] mt-1 tabular-nums">
                        <span className="flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-[#c93e2e]" />
                          {s.contracts}/5
                        </span>
                        <span className="flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5 text-[#b67b14]" />
                          {s.coins}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs font-bold text-[#7c6145] mt-0.5">
                        {language === 'ru' ? 'Пустой слот — новая игра' : 'Empty slot — new game'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {s.hasData &&
                    (confirmDel === s.slot ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSlot(s.slot);
                          setConfirmDel(null);
                        }}
                        className="vintage-btn bg-[#b82820] text-[#fff6df] px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        {language === 'ru' ? 'Сброс?' : 'Clear?'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDel(s.slot)}
                        className="vintage-btn bg-[#ebd4aa] text-[#6d3320] p-2 rounded-lg cursor-pointer"
                        title={language === 'ru' ? 'Очистить слот' : 'Clear slot'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => onSelectSlot(s.slot)}
                    className="vintage-btn bg-[#c93e2e] text-[#fff6df] px-3.5 py-2 rounded-xl font-display text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>{language === 'ru' ? 'ИГРАТЬ' : 'PLAY'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
