import { Users, Volume2 } from 'lucide-react';
import { ASSET_PATHS } from '../game/assets';
import { I18N, Language } from '../game/types';
import { CanvasPortrait } from './CanvasPortrait';

interface Props {
  language: Language;
  onPlay: () => void;
  onCoop: () => void;
  onOptions: () => void;
  onCollection: () => void;
  onCredits: () => void;
  onToggleLanguage: () => void;
  onTestSound: () => void;
}

export function TitleScreen({
  language,
  onPlay,
  onCoop,
  onOptions,
  onCollection,
  onCredits,
  onToggleLanguage,
  onTestSound,
}: Props) {
  const t = I18N[language];

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col items-center justify-between py-6 px-4 sm:py-8">
      {/* Hand-painted watercolor backdrop */}
      <img
        src={ASSET_PATHS.titleBg}
        alt="Inkwell Isle vintage harbor"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover scale-[1.01]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#1e140e]/50 via-[#1e140e]/15 to-[#1a110b]/75 pointer-events-none" />

      {/* Top quick sound unlock + language switcher */}
      <div className="relative z-10 w-full max-w-6xl flex justify-end items-center gap-2">
        <button
          onClick={onTestSound}
          className="vintage-btn bg-[#ffe078] text-[#1e1611] px-3.5 py-1.5 rounded-lg text-sm font-bold tracking-wide flex items-center gap-1.5 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>{t.soundCheck}</span>
        </button>
        <button
          onClick={onToggleLanguage}
          className="vintage-btn bg-[#f5e6c8] text-[#1e1611] px-4 py-1.5 rounded-lg text-sm font-bold tracking-wide cursor-pointer"
        >
          {language === 'ru' ? 'RU / EN' : 'EN / RU'}
        </button>
      </div>

      {/* Center vintage 1930s Title Marquee + Live Animated Pip */}
      <div className="relative z-10 flex flex-col items-center gap-3 text-center my-auto">
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-5 animate-float-slow">
          <CanvasPortrait
            subject="hero"
            width={176}
            height={176}
            className="w-28 h-28 sm:w-40 sm:h-40 drop-shadow-[0_8px_10px_rgba(20,12,8,0.55)]"
          />
          <div className="flex flex-col items-center sm:items-start">
            <h1 className="font-display text-[#f8e7be] ink-outline-lg leading-[0.95] tracking-tight text-5xl sm:text-7xl md:text-8xl">
              INKWELL
            </h1>
            <h2 className="font-display text-[#ebb242] ink-outline-lg leading-[0.96] tracking-wide text-4xl sm:text-6xl md:text-7xl -mt-1">
              CAPERS
            </h2>
          </div>
        </div>

        <p className="font-editorial italic text-[#f7ebd0] text-sm sm:text-lg ink-outline-sm max-w-md mt-1">
          {language === 'ru'
            ? 'Классический рисованный босс-раш 1930-х'
            : 'A Hand-Inked 1930s Cartoon Boss Rush'}
        </p>

        {/* Primary Menu Buttons */}
        <nav
          aria-label="Main menu"
          className="flex flex-col items-center gap-2.5 sm:gap-3 mt-3 sm:mt-4 w-full max-w-[260px]"
        >
          <button
            onClick={onPlay}
            className="vintage-btn animate-marquee-bob w-full bg-[#c93e2e] hover:bg-[#d84836] text-[#fff6df] font-display text-2xl sm:text-3xl tracking-wider py-2.5 px-8 rounded-xl cursor-pointer whitespace-nowrap"
          >
            {t.play}
          </button>

          <div className="grid grid-cols-1 gap-2 w-full">
            <button
              onClick={onCoop}
              className="vintage-btn w-full bg-[#2a9c6d] hover:bg-[#31b27d] text-[#fff8e6] font-display text-lg sm:text-xl tracking-wide py-2 px-6 rounded-xl cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
            >
              <Users className="w-5 h-5" />
              <span>{language === 'ru' ? 'CO-OP / ОНЛАЙН' : 'CO-OP / ONLINE'}</span>
            </button>
            <button
              onClick={onOptions}
              className="vintage-btn w-full bg-[#f5e6c8] text-[#1e1611] font-display text-lg sm:text-xl tracking-wide py-2 px-6 rounded-xl cursor-pointer whitespace-nowrap"
            >
              {t.options}
            </button>
            <button
              onClick={onCollection}
              className="vintage-btn w-full bg-[#f5e6c8] text-[#1e1611] font-display text-lg sm:text-xl tracking-wide py-2 px-6 rounded-xl cursor-pointer whitespace-nowrap"
            >
              {t.collection}
            </button>
            <button
              onClick={onCredits}
              className="vintage-btn w-full bg-[#ebd09d] text-[#1e1611] font-display text-lg sm:text-xl tracking-wide py-2 px-6 rounded-xl cursor-pointer whitespace-nowrap"
            >
              {t.credits}
            </button>
          </div>
        </nav>
      </div>

      {/* Subtle footer control tip */}
      <div className="relative z-10 text-xs sm:text-sm text-[#f4e6c7]/90 ink-outline-sm text-center">
        {t.controlsHint}
      </div>
    </div>
  );
}
