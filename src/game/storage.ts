import { GameSettings, RankGrade, SaveProgress, SaveSlotId, StageId } from './types';

const SETTINGS_KEY = 'inkwell_capers_settings_v3';
const LEGACY_PROGRESS_KEY = 'inkwell_capers_progress_v3';
const ACTIVE_SLOT_KEY = 'inkwell_capers_active_slot';

export const SAVE_SLOTS: SaveSlotId[] = ['A', 'B', 'C'];

function slotKey(slot: SaveSlotId): string {
  return `inkwell_capers_slot_${slot}`;
}

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.78,
  sfxVolume: 0.9,
  filmGrain: true,
  autoFire: false,
  language: 'ru',
  difficulty: 'regular',
  touchMode: 'auto',
  coopEnabled: false,
};

export function createEmptyProgress(): SaveProgress {
  return {
    stages: {
      carnival: { cleared: false, difficulties: {} },
      kettleton: { cleared: false, difficulties: {} },
      velvet: { cleared: false, difficulties: {} },
      barnacle: { cleared: false, difficulties: {} },
      ringmaster: { cleared: false, difficulties: {} },
      mausoleum_1: { cleared: false, difficulties: {} },
      rungun_1: { cleared: false, difficulties: {} },
      clockmaster: { cleared: false, difficulties: {} },
      mausoleum_2: { cleared: false, difficulties: {} },
      rungun_2: { cleared: false, difficulties: {} },
    },
    totalParries: 0,
    totalKnockouts: 0,
    totalDeaths: 0,
    contracts: 0,
    coins: 4,
    ownedWeapons: ['peashooter'],
    ownedCharms: [],
    unlockedSupers: [],
    equippedWeapon: 'peashooter',
    equippedWeaponB: 'peashooter',
    equippedCharm: 'none',
    equippedSuper: 'none',
  };
}

function hydrateProgress(raw: string | null): SaveProgress {
  if (!raw) return createEmptyProgress();
  try {
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    const base = createEmptyProgress();
    return {
      ...base,
      ...parsed,
      ownedWeapons: parsed.ownedWeapons?.length ? parsed.ownedWeapons : ['peashooter'],
      ownedCharms: parsed.ownedCharms ?? [],
      unlockedSupers: parsed.unlockedSupers ?? [],
      equippedWeapon: parsed.equippedWeapon ?? 'peashooter',
      equippedWeaponB: parsed.equippedWeaponB ?? parsed.equippedWeapon ?? 'peashooter',
      stages: {
        ...base.stages,
        ...(parsed.stages ?? {}),
      },
    };
  } catch {
    return createEmptyProgress();
  }
}

export function getActiveSlot(): SaveSlotId {
  try {
    const s = localStorage.getItem(ACTIVE_SLOT_KEY);
    if (s === 'A' || s === 'B' || s === 'C') return s;
  } catch {
    // ignore
  }
  return 'A';
}

export function setActiveSlot(slot: SaveSlotId): void {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, slot);
  } catch {
    // ignore
  }
}

export function loadSlotProgress(slot: SaveSlotId): SaveProgress {
  try {
    let raw = localStorage.getItem(slotKey(slot));
    // One-time migration from legacy single save into Slot A
    if (!raw && slot === 'A') {
      const legacy = localStorage.getItem(LEGACY_PROGRESS_KEY);
      if (legacy) {
        raw = legacy;
        localStorage.setItem(slotKey('A'), legacy);
      }
    }
    return hydrateProgress(raw);
  } catch {
    return createEmptyProgress();
  }
}

export function saveSlotProgress(slot: SaveSlotId, progress: SaveProgress): void {
  try {
    localStorage.setItem(slotKey(slot), JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export function resetSlotProgress(slot: SaveSlotId): SaveProgress {
  const empty = createEmptyProgress();
  saveSlotProgress(slot, empty);
  return empty;
}

export function hasSlotData(slot: SaveSlotId): boolean {
  try {
    if (localStorage.getItem(slotKey(slot))) return true;
    if (slot === 'A' && localStorage.getItem(LEGACY_PROGRESS_KEY)) return true;
  } catch {
    // ignore
  }
  return false;
}

export interface SlotSummary {
  slot: SaveSlotId;
  hasData: boolean;
  percent: number;
  contracts: number;
  coins: number;
  progress: SaveProgress;
}

export function getAllSlotsSummary(): SlotSummary[] {
  const totalStages = 10;
  return SAVE_SLOTS.map((slot) => {
    const progress = loadSlotProgress(slot);
    const clearedStages = Object.values(progress.stages).filter((s) => s?.cleared).length;
    const exists = hasSlotData(slot) || clearedStages > 0 || progress.totalDeaths > 0;
    return {
      slot,
      hasData: exists,
      percent: Math.round((clearedStages / totalStages) * 100),
      contracts: countClearedBosses(progress),
      coins: progress.coins,
      progress,
    };
  });
}

// Convenience wrappers referencing the active slot
export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadProgress(): SaveProgress {
  return loadSlotProgress(getActiveSlot());
}

export function saveProgress(progress: SaveProgress): void {
  saveSlotProgress(getActiveSlot(), progress);
}

export function resetProgress(): SaveProgress {
  return resetSlotProgress(getActiveSlot());
}

const RANK_ORDER: Record<RankGrade, number> = {
  C: 1,
  B: 2,
  'B+': 3,
  'A-': 4,
  A: 5,
  'A+': 6,
  S: 7,
};

export function isBetterRank(next: RankGrade, prev?: RankGrade): boolean {
  if (!prev) return true;
  return RANK_ORDER[next] > RANK_ORDER[prev];
}

export function countClearedBosses(progress: SaveProgress): number {
  const bosses: StageId[] = ['kettleton', 'velvet', 'barnacle', 'ringmaster', 'clockmaster'];
  return bosses.filter((id) => progress.stages[id]?.cleared).length;
}
