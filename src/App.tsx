import { useCallback, useEffect, useRef, useState } from 'react';
import { CollectionModal } from './components/CollectionModal';
import { CreditsModal } from './components/CreditsModal';
import { EquipCardModal } from './components/EquipCardModal';
import { HudAndOverlays } from './components/HudAndOverlays';
import { MobileControls } from './components/MobileControls';
import { OnlineCoopModal } from './components/OnlineCoopModal';
import { OptionsModal } from './components/OptionsModal';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMap } from './components/WorldMap';
import { preloadAllImages } from './game/assets';
import { AudioEngine } from './game/audio';
import { GameEngine } from './game/engine';
import { FilmOverlay } from './game/filmOverlay';
import { OnlineCoopClient, OnlineRoomSnapshot } from './game/network';
import {
  getActiveSlot,
  loadSettings,
  loadSlotProgress,
  resetSlotProgress,
  saveSettings,
  saveSlotProgress,
  setActiveSlot,
} from './game/storage';
import {
  CharmId,
  Difficulty,
  GameSettings,
  HudSnapshot,
  SaveProgress,
  SaveSlotId,
  ScreenId,
  StageId,
  SuperArtId,
  WORLD_H,
  WORLD_W,
  WeaponId,
} from './game/types';

type ActiveModal = 'none' | 'options' | 'collection' | 'credits' | 'shop' | 'slots' | 'equip' | 'online';

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [activeSlot, setActiveSlotState] = useState<SaveSlotId>(() => getActiveSlot());
  const [progress, setProgress] = useState<SaveProgress>(() => loadSlotProgress(getActiveSlot()));
  const [screen, setScreen] = useState<ScreenId>('title');
  const [modal, setModal] = useState<ActiveModal>('none');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [onlineSnap, setOnlineSnap] = useState<OnlineRoomSnapshot>({
    status: 'offline',
    role: 'none',
    code: '',
    playerCount: 0,
    serverUrl: '',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const menuGrainRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const onlineRef = useRef<OnlineCoopClient | null>(null);
  const activeSlotRef = useRef<SaveSlotId>(activeSlot);
  activeSlotRef.current = activeSlot;
  const currentStageRef = useRef<{ id: StageId; diff: Difficulty }>({
    id: 'kettleton',
    diff: settings.difficulty,
  });

  useEffect(() => {
    preloadAllImages();
    const audio = new AudioEngine();
    audio.setVolumes(settings.musicVolume, settings.sfxVolume);
    audioRef.current = audio;

    const coarse =
      window.matchMedia?.('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0;
    setIsTouchDevice(Boolean(coarse));

    const online = new OnlineCoopClient();
    online.onStateChange = (snap) => setOnlineSnap(snap);
    online.onStartStage = (stageId, difficulty) => {
      currentStageRef.current = { id: stageId, diff: difficulty };
      setModal('none');
      setHud(null);
      setScreen('playing');
    };
    online.onRemoteSync = (data) => {
      engineRef.current?.applyRemotePlayer(data);
      if (typeof data.bossHp === 'number') {
        engineRef.current?.applyRemoteBoss(data.bossHp, data.bossPhase, data.bossScore);
      }
    };
    online.onRemoteDamage = (dmg) => {
      engineRef.current?.applyRemoteDamage(dmg);
    };
    onlineRef.current = online;
    setOnlineSnap(online.getSnapshot());

    const unlockOnce = () => {
      audio.unlock();
      if (screen === 'title') audio.playMusic('title');
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      online.disconnect();
      audio.stopMusic();
      engineRef.current?.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSettingsChange = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    audioRef.current?.setVolumes(next.musicVolume, next.sfxVolume);
    engineRef.current?.updateSettings(next);
  };

  // Switch music seamlessly between title, map, and shop
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (modal === 'shop') {
      audio.playMusic('shop');
    } else if (screen === 'title') {
      audio.playMusic('title');
    } else if (screen === 'map') {
      audio.playMusic('map');
    }
  }, [screen, modal]);

  // Ambient vintage film grain over menus
  useEffect(() => {
    if (screen === 'playing') return;
    const canvas = menuGrainRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const film = new FilmOverlay();
    let raf = 0;
    let last = performance.now();
    const start = last;

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const t = (ts - start) / 1000;
      film.update(dt);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      film.draw(ctx, canvas.width, canvas.height, t, settings.filmGrain, 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [screen, settings.filmGrain]);

  // CRITICAL FIX for black screen after defeating Boss 1:
  // Always create a fresh GameEngine bound to the newly mounted <canvas> element
  // and fully destroy + nullify it on cleanup when leaving 'playing'!
  useEffect(() => {
    if (screen !== 'playing') return;
    const canvas = canvasRef.current;
    const audio = audioRef.current;
    if (!canvas || !audio) return;

    const engine = new GameEngine(canvas, settings, progress, audio, {
      onHudUpdate: (snap) => setHud(snap),
      onProgressSave: (nextProg) => {
        setProgress(nextProg);
        saveSlotProgress(activeSlotRef.current, nextProg);
      },
    });
    const online = onlineRef.current;
    if (online && onlineSnap.status === 'ready' && onlineSnap.role !== 'none') {
      engine.setOnlineBridge(
        onlineSnap.role,
        (payload) => online.sendPlayerSync(payload),
        (dmg) => online.sendDamage(dmg)
      );
    }
    engineRef.current = engine;

    const { id, diff } = currentStageRef.current;
    engine.startStage(id, diff);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const playSfx = useCallback((name: string) => {
    audioRef.current?.playSfx(name);
  }, []);

  const handleTestSound = useCallback(() => {
    audioRef.current?.testSound();
  }, []);

  const openModal = (m: ActiveModal) => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    setModal(m);
  };

  const handleGoMap = () => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    engineRef.current?.destroy();
    engineRef.current = null;
    setHud(null);
    setModal('none');
    setScreen('map');
  };

  const handleStartStage = (stageId: StageId, difficulty: Difficulty) => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('click');
    currentStageRef.current = { id: stageId, diff: difficulty };
    setModal('none');
    setHud(null);
    if (screen === 'playing' && engineRef.current) {
      engineRef.current.startStage(stageId, difficulty);
    } else {
      setScreen('playing');
    }
  };

  const handleRetry = () => {
    audioRef.current?.playSfx('click');
    const { id, diff } = currentStageRef.current;
    engineRef.current?.startStage(id, diff);
  };

  const handleSelectSaveSlot = (slot: SaveSlotId) => {
    audioRef.current?.playSfx('click');
    setActiveSlot(slot);
    setActiveSlotState(slot);
    const loaded = loadSlotProgress(slot);
    setProgress(loaded);
    engineRef.current?.updateProgress(loaded);
    setModal('none');
    setScreen('map');
  };

  const handleDeleteSaveSlot = (slot: SaveSlotId) => {
    audioRef.current?.playSfx('click');
    const empty = resetSlotProgress(slot);
    if (slot === activeSlot) {
      setProgress(empty);
      engineRef.current?.updateProgress(empty);
    }
  };

  const handleResetProgress = () => {
    const empty = resetSlotProgress(activeSlot);
    setProgress(empty);
    engineRef.current?.updateProgress(empty);
    audioRef.current?.playSfx('click');
  };

  // Shop & Equip Card handlers
  const commitProgress = (next: SaveProgress) => {
    setProgress(next);
    saveSlotProgress(activeSlot, next);
    engineRef.current?.updateProgress(next);
  };

  const handleBuyWeapon = (id: WeaponId, price: number) => {
    if (progress.coins < price || progress.ownedWeapons.includes(id)) return;
    audioRef.current?.playSfx('coin');
    commitProgress({
      ...progress,
      coins: progress.coins - price,
      ownedWeapons: [...progress.ownedWeapons, id],
      equippedWeapon: id,
    });
  };

  const handleEquipWeaponA = (id: WeaponId) => {
    audioRef.current?.playSfx('click');
    commitProgress({ ...progress, equippedWeapon: id });
  };

  const handleEquipWeaponB = (id: WeaponId) => {
    audioRef.current?.playSfx('click');
    commitProgress({ ...progress, equippedWeaponB: id });
  };

  const handleEquipSuper = (id: SuperArtId) => {
    audioRef.current?.playSfx('click');
    commitProgress({ ...progress, equippedSuper: id });
  };

  const handleBuyCharm = (id: Exclude<CharmId, 'none'>, price: number) => {
    if (progress.coins < price || progress.ownedCharms.includes(id)) return;
    audioRef.current?.playSfx('coin');
    commitProgress({
      ...progress,
      coins: progress.coins - price,
      ownedCharms: [...progress.ownedCharms, id],
      equippedCharm: id,
    });
  };

  const handleEquipCharm = (id: CharmId) => {
    audioRef.current?.playSfx('click');
    commitProgress({ ...progress, equippedCharm: id });
  };

  const showTouch =
    screen === 'playing' &&
    hud?.battlePhase === 'active' &&
    (settings.touchMode === 'always' ||
      (settings.touchMode === 'auto' && isTouchDevice));

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#17100c]">
      {screen === 'title' && (
        <TitleScreen
          language={settings.language}
          onPlay={() => openModal('slots')}
          onCoop={() => openModal('online')}
          onOptions={() => openModal('options')}
          onCollection={() => openModal('collection')}
          onCredits={() => openModal('credits')}
          onToggleLanguage={() => {
            audioRef.current?.playSfx('click');
            handleSettingsChange({
              ...settings,
              language: settings.language === 'ru' ? 'en' : 'ru',
            });
          }}
          onTestSound={handleTestSound}
        />
      )}

      {screen === 'map' && (
        <WorldMap
          language={settings.language}
          defaultDifficulty={settings.difficulty}
          coopEnabled={settings.coopEnabled}
          showTouchJoystick={
            settings.touchMode === 'always' ||
            (settings.touchMode === 'auto' && isTouchDevice)
          }
          activeSlot={activeSlot}
          onlineConnected={onlineSnap.status === 'ready'}
          progress={progress}
          onToggleCoop={() => {
            audioRef.current?.playSfx('click');
            handleSettingsChange({ ...settings, coopEnabled: !settings.coopEnabled });
          }}
          onOpenOnline={() => openModal('online')}
          onOpenEquipCard={() => openModal('equip')}
          onOpenSaveSlots={() => openModal('slots')}
          onSelectStage={handleStartStage}
          onOpenShop={() => openModal('shop')}
          onBackTitle={() => {
            audioRef.current?.playSfx('click');
            setScreen('title');
          }}
          onOpenOptions={() => openModal('options')}
          onOpenCollection={() => openModal('collection')}
          onFootstep={() => audioRef.current?.playSfx('footstep')}
          onTestSound={handleTestSound}
        />
      )}

      {screen !== 'playing' && (
        <canvas
          ref={menuGrainRef}
          width={960}
          height={540}
          className="fixed inset-0 w-full h-full pointer-events-none z-20"
          aria-hidden="true"
        />
      )}

      {screen === 'playing' && (
        <div className="relative w-full h-full flex items-center justify-center bg-[#120c08]">
          <canvas
            ref={canvasRef}
            width={WORLD_W}
            height={WORLD_H}
            className="w-full h-full object-contain max-w-full max-h-full"
          />

          {hud && (
            <HudAndOverlays
              hud={hud}
              language={settings.language}
              onPauseToggle={() => engineRef.current?.togglePause()}
              onRetry={handleRetry}
              onMap={handleGoMap}
              onPlaySfx={playSfx}
              onTestSound={handleTestSound}
            />
          )}

          {engineRef.current && (
            <MobileControls
              input={engineRef.current.input}
              language={settings.language}
              cards={hud?.cards ?? 0}
              visible={showTouch}
            />
          )}
        </div>
      )}

      {modal === 'shop' && (
        <ShopModal
          language={settings.language}
          progress={progress}
          onBuyWeapon={handleBuyWeapon}
          onEquipWeapon={handleEquipWeaponA}
          onBuyCharm={handleBuyCharm}
          onEquipCharm={handleEquipCharm}
          onOpenEquipCard={() => openModal('equip')}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'slots' && (
        <SaveSlotsModal
          language={settings.language}
          activeSlot={activeSlot}
          onSelectSlot={handleSelectSaveSlot}
          onDeleteSlot={handleDeleteSaveSlot}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'equip' && (
        <EquipCardModal
          language={settings.language}
          progress={progress}
          isCoop={settings.coopEnabled || onlineSnap.status === 'ready'}
          onEquipWeaponA={handleEquipWeaponA}
          onEquipWeaponB={handleEquipWeaponB}
          onEquipCharm={handleEquipCharm}
          onEquipSuper={handleEquipSuper}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'online' && (
        <OnlineCoopModal
          language={settings.language}
          snapshot={onlineSnap}
          defaultDifficulty={settings.difficulty}
          onCreateRoom={(url) => onlineRef.current?.createRoom(url)}
          onJoinRoom={(code, url) => onlineRef.current?.joinRoom(code, url)}
          onDisconnect={() => onlineRef.current?.disconnect()}
          onStartOnlineStage={(stageId, diff) => onlineRef.current?.startStage(stageId, diff)}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'options' && (
        <OptionsModal
          settings={settings}
          onChange={handleSettingsChange}
          onResetProgress={handleResetProgress}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'collection' && (
        <CollectionModal
          language={settings.language}
          progress={progress}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'credits' && (
        <CreditsModal
          language={settings.language}
          onClose={() => setModal('none')}
        />
      )}
    </main>
  );
}
