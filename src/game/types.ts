export type ScreenId = 'title' | 'map' | 'playing';
export type IsleId = 1 | 2 | 3;
export type StageMode = 'boss' | 'gallery' | 'mausoleum' | 'rungun';

export type StageId =
  | 'carnival'
  | 'kettleton'
  | 'velvet'
  | 'barnacle'
  | 'ringmaster'
  | 'mausoleum_1'
  | 'rungun_1'
  | 'clockmaster'
  | 'mausoleum_2'
  | 'rungun_2';

export type Difficulty = 'simple' | 'regular' | 'expert';
export type Language = 'ru' | 'en';
export type RankGrade = 'S' | 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'C';
export type TouchMode = 'auto' | 'always' | 'off';

export type SaveSlotId = 'A' | 'B' | 'C';
export type WeaponId = 'peashooter' | 'spread' | 'chaser' | 'roundabout' | 'lobber';
export type CharmId = 'none' | 'heart' | 'smoke' | 'coffee';
export type SuperArtId = 'none' | 'beam' | 'shield';

export type BattlePhase =
  | 'intro'
  | 'active'
  | 'paused'
  | 'knockout'
  | 'victory'
  | 'defeat';

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  filmGrain: boolean;
  autoFire: boolean;
  language: Language;
  difficulty: Difficulty;
  touchMode: TouchMode;
  coopEnabled: boolean;
}

export interface StageRecord {
  cleared: boolean;
  bestRank?: RankGrade;
  bestTime?: number;
  bestScore?: number;
  difficulties: Partial<Record<Difficulty, boolean>>;
  bestHpLeft?: number;
  maxParries?: number;
  noHit?: boolean;
}

export interface SaveProgress {
  stages: Record<StageId, StageRecord>;
  totalParries: number;
  totalKnockouts: number;
  totalDeaths: number;
  contracts: number;
  coins: number;
  ownedWeapons: WeaponId[];
  ownedCharms: CharmId[];
  unlockedSupers: SuperArtId[];
  equippedWeapon: WeaponId;
  equippedWeaponB: WeaponId;
  equippedCharm: CharmId;
  equippedSuper: SuperArtId;
}

export interface WeaponMeta {
  id: WeaponId;
  price: number;
  color: string;
  name: Record<Language, string>;
  desc: Record<Language, string>;
}

export interface CharmMeta {
  id: Exclude<CharmId, 'none'>;
  price: number;
  color: string;
  name: Record<Language, string>;
  desc: Record<Language, string>;
}

export const WEAPONS: WeaponMeta[] = [
  {
    id: 'peashooter',
    price: 0,
    color: '#3388ee',
    name: { ru: 'Горохострел', en: 'Peashooter' },
    desc: {
      ru: 'Классические чернильные дротики. Дальний и точный огонь.',
      en: 'Classic cobalt ink darts. Reliable long-range fire.',
    },
  },
  {
    id: 'spread',
    price: 3,
    color: '#d93d32',
    name: { ru: 'Веерный залп', en: 'Spread Shot' },
    desc: {
      ru: 'Выпускает 5 алых искр веером. Мощный урон вблизи!',
      en: 'Fires 5 crimson sparks in a wide fan. Huge close damage!',
    },
  },
  {
    id: 'chaser',
    price: 4,
    color: '#2e9e68',
    name: { ru: 'Самонаводка', en: 'Chaser' },
    desc: {
      ru: 'Изумрудные звёзды сами летят прямо в босса и врагов.',
      en: 'Emerald ink-stars lock on and chase the nearest foe.',
    },
  },
  {
    id: 'roundabout',
    price: 4,
    color: '#e6a82e',
    name: { ru: 'Бумеранг', en: 'Roundabout' },
    desc: {
      ru: 'Золотые лезвия летят вперёд и возвращаются назад с двойной силой!',
      en: 'Golden blades whip forward then boomerang back across the screen!',
    },
  },
  {
    id: 'lobber',
    price: 3,
    color: '#9b4de0',
    name: { ru: 'Прыгунчик', en: 'Lobber' },
    desc: {
      ru: 'Тяжёлые чернильные шары скачут по полу и наносят огромный урон!',
      en: 'Heavy violet ink orbs arc high and bounce hard for big damage!',
    },
  },
];

export const CHARMS: CharmMeta[] = [
  {
    id: 'heart',
    price: 3,
    color: '#c93e2e',
    name: { ru: 'Лишнее сердце', en: 'Extra Heart' },
    desc: {
      ru: 'Даёт +1 максимальное HP в каждом бою.',
      en: 'Grants +1 Max HP in every battle.',
    },
  },
  {
    id: 'smoke',
    price: 3,
    color: '#6b4c8a',
    name: { ru: 'Дымовой рывок', en: 'Smoke Bomb' },
    desc: {
      ru: 'Неуязвимый рывок сквозь любые атаки в облаке чернил.',
      en: 'Turn invisible in a puff of ink during your dash!',
    },
  },
  {
    id: 'coffee',
    price: 4,
    color: '#8f5a2b',
    name: { ru: 'Чашка кофе', en: 'Espresso Mug' },
    desc: {
      ru: 'Карты супер-атаки заряжаются автоматически на протяжении всего боя.',
      en: 'Passively fills your EX Super card meter all battle long.',
    },
  },
];

export interface HudSnapshot {
  screen: ScreenId;
  stageId: StageId;
  stageMode: StageMode;
  difficulty: Difficulty;
  battlePhase: BattlePhase;
  coopEnabled: boolean;
  hp: number;
  maxHp: number;
  cards: number;
  maxCards: number;
  cardMeter: number;
  p2Hp?: number;
  p2MaxHp?: number;
  p2Cards?: number;
  p2CardMeter?: number;
  p2Dead?: boolean;
  p1Dead?: boolean;
  equippedWeapon: WeaponId;
  bossHpRatio: number;
  bossPhase: number;
  bossMaxPhases: number;
  bossName: string;
  bossSubtitle: string;
  elapsed: number;
  parries: number;
  superCount: number;
  score: number;
  combo: number;
  targetGoal: number;
  phaseMarkers: number[];
  introBannerText: string;
  rank?: RankGrade;
  deathQuote?: string;
  isNewBest?: boolean;
  coinsEarned?: number;
  totalCoins?: number;
  unlockedSuperName?: string;
  timeBonus?: boolean;
  hpBonus?: boolean;
  parryBonus?: boolean;
  skillBonus?: boolean;
  defeatProgress: number;
}

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const GROUND_Y = 596;

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  moveX: number;
  moveY: number;
  jumpHeld: boolean;
  jumpPressed: boolean;
  shootHeld: boolean;
  dashPressed: boolean;
  exPressed: boolean;
  lockHeld: boolean;
  switchWeaponPressed: boolean;
  pausePressed: boolean;
}

export type HeroAnimState =
  | 'idle'
  | 'run'
  | 'jump_up'
  | 'jump_fall'
  | 'duck'
  | 'dash'
  | 'parry'
  | 'ex'
  | 'hurt'
  | 'victory'
  | 'dead';

export interface HeroEntity {
  playerIndex: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  ducking: boolean;
  aimX: number;
  aimY: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  hurtTimer: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashAirUsed: boolean;
  dashDir: 1 | -1;
  parryTimer: number;
  parryCooldown: number;
  parrySuccessFlash: number;
  exTimer: number;
  shootTimer: number;
  muzzleTimer: number;
  cards: number;
  maxCards: number;
  cardMeter: number;
  anim: HeroAnimState;
  animTime: number;
  blinkTimer: number;
  stepTimer: number;
  squashX: number;
  squashY: number;
  ghostY: number;
  ghostRevivable: boolean;
  spreadToggle: number;
}

export interface PlayerBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseDirX: number;
  baseSpeed: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  isEx: boolean;
  weapon: WeaponId;
  angle: number;
  pierce: number;
  hitIds: Set<number>;
}

export interface EnemyProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  parryable: boolean;
  parried: boolean;
  life: number;
  maxLife: number;
  kind:
    | 'sugar'
    | 'steam_ring'
    | 'tea_drop'
    | 'tea_bag'
    | 'cinder'
    | 'shockwave'
    | 'mask_orb'
    | 'silk_fan'
    | 'note'
    | 'rose'
    | 'spotlight_beam'
    | 'marionette'
    | 'barrel'
    | 'clam'
    | 'buoy'
    | 'tide_wave'
    | 'torpedo'
    | 'swordfish'
    | 'jellyfish'
    | 'sound_ring'
    | 'lightning_bolt'
    | 'pearl'
    | 'ghost'
    | 'gear'
    | 'pin';
  gravity: number;
  bounce: boolean;
  bounceCount: number;
  color: string;
  angle: number;
  spin: number;
  wobblePhase: number;
  telegraph?: number;
  hp?: number;
  maxHp?: number;
  hitFlash?: number;
  targetX?: number;
  targetY?: number;
  width?: number;
  height?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  grow: number;
  life: number;
  maxLife: number;
  color: string;
  outline?: boolean;
  kind: 'puff' | 'spark' | 'star' | 'ink' | 'confetti' | 'ring' | 'bubble' | 'note' | 'heart' | 'feathers' | 'steam';
  rotation: number;
  spin: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface BossHitbox {
  x: number;
  y: number;
  rx: number;
  ry: number;
  contactDamage?: boolean;
}

export interface StageMeta {
  id: StageId;
  isle: IsleId;
  mode: StageMode;
  order: number;
  mapX: number;
  mapY: number;
  accent: string;
  isBonus?: boolean;
  superReward?: SuperArtId;
  name: Record<Language, string>;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  desc: Record<Language, string>;
  defeatQuotes: Record<Language, string[]>;
  phases: number;
}

export const ISLE_INFO: Record<IsleId, { name: Record<Language, string>; shopPos: { x: number; y: number } }> = {
  1: { name: { ru: 'ОСТРОВ I · НАБЕРЕЖНАЯ', en: 'ISLE I · INKWELL HARBOR' }, shopPos: { x: 52, y: 63 } },
  2: { name: { ru: 'ОСТРОВ II · ЯРМАРКА', en: 'ISLE II · FUNFAIR RIDGE' }, shopPos: { x: 28, y: 68 } },
  3: { name: { ru: 'ОСТРОВ III · ЦИТАДЕЛЬ', en: 'ISLE III · CLOCKWORK CITADEL' }, shopPos: { x: 50, y: 71 } },
};

export const STAGES: StageMeta[] = [
  // ── ISLE 1 ────────────────────────────────────────────────────
  {
    id: 'carnival',
    isle: 1,
    mode: 'gallery',
    order: 0,
    mapX: 24.5,
    mapY: 70,
    accent: '#c84b31',
    isBonus: true,
    name: { ru: 'ЯРМАРОЧНЫЙ ТИР', en: 'CARNIVAL GALLERY' },
    title: { ru: 'Стрелковый тир', en: 'Boardwalk Shooting Gallery' },
    subtitle: { ru: 'Разминка и монеты', en: 'Warm-up & Coins' },
    desc: {
      ru: 'Сбивайте деревянных уточек, копите монеты и отбивайте розовые шары двойным прыжком!',
      en: 'Knock down painted ducks, earn coins, and double-jump parry pink balloons!',
    },
    defeatQuotes: { ru: ['«Почти поймал золотую уточку!»'], en: ['"Almost nabbed the golden duck!"'] },
    phases: 1,
  },
  {
    id: 'kettleton',
    isle: 1,
    mode: 'boss',
    order: 1,
    mapX: 27,
    mapY: 36,
    accent: '#c96f28',
    name: { ru: 'СЭР ЧАЙНИКТОН', en: 'SIR KETTLETON' },
    title: { ru: 'Паровой барон кухни', en: 'The Boiler Baron' },
    subtitle: { ru: 'Фабрика пара · 3 фазы', en: 'Steam Foundry · 3 Phases' },
    desc: {
      ru: 'Вспыльчивый медный самовар в монокле. Парируйте розовые кубики сахара и чайные пакетики!',
      en: 'A fiery brass teapot baron. Double-jump parry pink sugar cubes and tea bags!',
    },
    defeatQuotes: {
      ru: ['«Чай подан… с кипятком!»', '«В следующий раз клади меньше сахара!»'],
      en: ['"Tea time is served… piping hot!"', '"Two lumps of defeat for you, chum!"'],
    },
    phases: 3,
  },
  {
    id: 'velvet',
    isle: 1,
    mode: 'boss',
    order: 2,
    mapX: 56,
    mapY: 19,
    accent: '#9c2c48',
    name: { ru: 'МАДАМ ВЕЛЬВЕТ', en: 'MADAME VELVET' },
    title: { ru: 'Королева марионеток', en: 'The Grand Puppeteer' },
    subtitle: { ru: 'Театр водевиля · 3 фазы', en: 'Vaudeville Stage · 3 Phases' },
    desc: {
      ru: 'Примадонна с фарфоровой маской и танцующими куклами. Отбивайте розовые ноты и розы!',
      en: 'An opera diva with marionette soldiers. Double-jump parry pink soprano notes and roses!',
    },
    defeatQuotes: {
      ru: ['«Занавес опускается, аплодисменты!»', '«Вы сбились с ритма в третьем акте!»'],
      en: ['"Curtain call! Take a clumsy bow!"', '"You missed your cue in Act Two!"'],
    },
    phases: 3,
  },
  {
    id: 'barnacle',
    isle: 1,
    mode: 'boss',
    order: 3,
    mapX: 84,
    mapY: 42,
    accent: '#286475',
    name: { ru: 'КАПИТАН КЛЕШНЯ', en: 'CAPT. BARNACLE' },
    title: { ru: 'Затонувший адмирал', en: 'The Sunken Admiral' },
    subtitle: { ru: 'Лунная гавань · 3 фазы', en: 'Moonlit Harbor · 3 Phases' },
    desc: {
      ru: 'Огромный краб-капитан на скрипящем пирсе. Парируйте розовые буйки и медуз!',
      en: 'A colossal crab admiral on a creaky pier. Double-jump parry pink buoys and jellyfish!',
    },
    defeatQuotes: {
      ru: ['«Свистать всех наверх, сухопутный!»', '«Моя клешня бьёт точнее пушки!»'],
      en: ['"Back to the brine, landlubber!"', '"This harbor belongs to the tide!"'],
    },
    phases: 3,
  },

  // ── ISLE 2 ────────────────────────────────────────────────────
  {
    id: 'ringmaster',
    isle: 2,
    mode: 'boss',
    order: 4,
    mapX: 28,
    mapY: 28,
    accent: '#b82e3b',
    name: { ru: 'БАРОН БОППО', en: 'BARON BOPPO' },
    title: { ru: 'Цирковой директор', en: 'Big-Top Ringmaster' },
    subtitle: { ru: 'Цирк шапито · 3 фазы', en: 'Big-Top Circus · 3 Phases' },
    desc: {
      ru: 'Безумный жонглёр в цилиндре! Пылающие кегли, пушки и розовые цирковые шары!',
      en: 'A manic juggling showman! Flaming pins, cannonballs, and pink parade balloons!',
    },
    defeatQuotes: {
      ru: ['«Ап-чхи! Вы не попали в обруч!»', '«Публика требует ещё один бис!»'],
      en: ['"Step right up for another flop!"', '"The crowd roars for an encore!"'],
    },
    phases: 3,
  },
  {
    id: 'mausoleum_1',
    isle: 2,
    mode: 'mausoleum',
    order: 5,
    mapX: 57,
    mapY: 24,
    accent: '#7a4ca6',
    superReward: 'beam',
    name: { ru: 'МАВЗОЛЕЙ I', en: 'MAUSOLEUM I' },
    title: { ru: 'Склеп старого кубка', en: 'Crypt of the Chalice' },
    subtitle: { ru: 'Испытание парирования · Супер-арт I', en: 'Parry Trial · Super Art I' },
    desc: {
      ru: 'Оружие отключено! Парируйте двойным прыжком всех розовых призраков, чтобы защитить урну и открыть Супер-Луч!',
      en: 'No weapons! Double-jump parry every pink ghost before it reaches the urn to unlock the Super Beam!',
    },
    defeatQuotes: {
      ru: ['«Призраки добрались до урны…»'],
      en: ['"The ghosts claimed the chalice…"'],
    },
    phases: 1,
  },
  {
    id: 'rungun_1',
    isle: 2,
    mode: 'rungun',
    order: 6,
    mapX: 71,
    mapY: 66,
    accent: '#3e8c54',
    name: { ru: 'КАНЬОННАЯ ТРОПА', en: 'FOREST FOLIO' },
    title: { ru: 'Уровень Run & Gun', en: 'Run & Gun Adventure' },
    subtitle: { ru: 'Платформер · 5 монет', en: 'Scrolling Stage · 5 Coins' },
    desc: {
      ru: 'Бегите вправо, перепрыгивайте ловушки, отстреливайте чернильных врагов, соберите 5 монет и доберитесь до финиша!',
      en: 'Race right across platforms, blast ink monsters, snag 5 gold coins, and reach the finish banner!',
    },
    defeatQuotes: {
      ru: ['«До финиша оставалось совсем чуть-чуть!»'],
      en: ['"The finish line was just ahead!"'],
    },
    phases: 1,
  },

  // ── ISLE 3 ────────────────────────────────────────────────────
  {
    id: 'clockmaster',
    isle: 3,
    mode: 'boss',
    order: 7,
    mapX: 51,
    mapY: 26,
    accent: '#b58428',
    name: { ru: 'МАСТЕР ТИК-ТАК', en: 'MASTER TICKTOCK' },
    title: { ru: 'Хранитель цитадели', en: 'Clocktower Sovereign' },
    subtitle: { ru: 'Часовая башня · 3 фазы', en: 'Grand Clocktower · 3 Phases' },
    desc: {
      ru: 'Живой бронзовый циферблат! Летающие шестерёнки, маятники, бой колоколов и розовые песочные часы!',
      en: 'A colossal living clockface! Spinning gears, gong waves, and pink hourglass orbs!',
    },
    defeatQuotes: {
      ru: ['«Ваше время вышло, тик-так!»', '«Секундная стрелка не ждёт опоздавших!»'],
      en: ['"Time’s up! Tick-tock, kiddo!"', '"You’re out of sync with the chimes!"'],
    },
    phases: 3,
  },
  {
    id: 'mausoleum_2',
    isle: 3,
    mode: 'mausoleum',
    order: 8,
    mapX: 21,
    mapY: 42,
    accent: '#4d66b0',
    superReward: 'shield',
    name: { ru: 'МАВЗОЛЕЙ II', en: 'MAUSOLEUM II' },
    title: { ru: 'Башня лунных теней', en: 'Moonlit Shadow Crypt' },
    subtitle: { ru: 'Ускоренные призраки · Супер-арт II', en: 'Fast Ghosts · Super Art II' },
    desc: {
      ru: 'Вторая гробница с быстрыми парными призраками! Защитите урну и получите Супер-Щит неуязвимости!',
      en: 'Faster twin-wave ghost rush! Protect the urn to unlock the Invincibility Super Shield!',
    },
    defeatQuotes: {
      ru: ['«Тени оказались быстрее прыжка!»'],
      en: ['"Those ghosts slipped right past!"'],
    },
    phases: 1,
  },
  {
    id: 'rungun_2',
    isle: 3,
    mode: 'rungun',
    order: 9,
    mapX: 76,
    mapY: 44,
    accent: '#546c87',
    name: { ru: 'ПАРОВАЯ ДОРОГА', en: 'RAILWAY RAMPAGE' },
    title: { ru: 'Ночной Run & Gun', en: 'Twilight Run & Gun' },
    subtitle: { ru: 'Платформер · 5 монет', en: 'Scrolling Stage · 5 Coins' },
    desc: {
      ru: 'Сражайтесь с часовыми дронами и прыгающими жуками над мостом цитадели, соберите 5 монет!',
      en: 'Battle gear drones and leaping beetles along the viaduct and gather 5 gold coins!',
    },
    defeatQuotes: {
      ru: ['«Поезд не ждёт отстающих!»'],
      en: ['"Missed the midnight express!"'],
    },
    phases: 1,
  },
];

export const DIFFICULTY_INFO: Record<
  Difficulty,
  { label: Record<Language, string>; hpMult: number; speedMult: number; playerHp: number; desc: Record<Language, string> }
> = {
  simple: {
    label: { ru: 'ПРОСТОЙ', en: 'SIMPLE' },
    hpMult: 0.72,
    speedMult: 0.84,
    playerHp: 5,
    desc: { ru: '5 HP · Мягче атаки', en: '5 HP · Gentler patterns' },
  },
  regular: {
    label: { ru: 'ОБЫЧНЫЙ', en: 'REGULAR' },
    hpMult: 1.0,
    speedMult: 1.0,
    playerHp: 4,
    desc: { ru: '4 HP · Классика', en: '4 HP · Classic balance' },
  },
  expert: {
    label: { ru: 'ЭКСПЕРТ', en: 'EXPERT' },
    hpMult: 1.28,
    speedMult: 1.18,
    playerHp: 3,
    desc: { ru: '3 HP · Для асов!', en: '3 HP · True ace mode!' },
  },
};

export function getFlagColor(rank?: RankGrade): 'none' | 'red' | 'yellow' | 'rainbow' {
  if (!rank) return 'none';
  if (rank === 'S') return 'rainbow';
  if (rank === 'A-' || rank === 'A' || rank === 'A+') return 'yellow';
  return 'red';
}

export interface I18nStrings {
  play: string;
  options: string;
  collection: string;
  credits: string;
  back: string;
  map: string;
  shop: string;
  fight: string;
  practice: string;
  enter: string;
  difficulty: string;
  bestRank: string;
  notCleared: string;
  music: string;
  sfx: string;
  filmGrain: string;
  autoFire: string;
  language: string;
  touchControls: string;
  touchAuto: string;
  touchAlways: string;
  touchOff: string;
  resetProgress: string;
  confirmReset: string;
  cancel: string;
  pause: string;
  resume: string;
  retry: string;
  worldMap: string;
  victoryTitle: string;
  defeatTitle: string;
  time: string;
  hpBonus: string;
  parries: string;
  superUses: string;
  skillLevel: string;
  grade: string;
  newBest: string;
  controlsHint: string;
  jump: string;
  shoot: string;
  dash: string;
  exSuper: string;
  on: string;
  off: string;
  collectionSub: string;
  unlocked: string;
  locked: string;
  creditsSub: string;
  bossProgress: string;
  score: string;
  combo: string;
  coins: string;
  buy: string;
  equip: string;
  equipped: string;
  coop: string;
  solo: string;
  weapons: string;
  charms: string;
  walkHint: string;
  soundCheck: string;
}

export const I18N: Record<Language, I18nStrings> = {
  ru: {
    play: 'PLAY',
    options: 'OPTIONS',
    collection: 'COLLECTION',
    credits: 'CREDITS',
    back: 'НАЗАД',
    map: 'КАРТА',
    shop: 'ЛАВКА',
    fight: 'В БОЙ!',
    practice: 'НАЧАТЬ',
    enter: 'ВОЙТИ',
    difficulty: 'Сложность',
    bestRank: 'Лучший ранг',
    notCleared: 'Ещё не пройдено',
    music: 'Музыка',
    sfx: 'Звуки',
    filmGrain: 'Эффект киноплёнки',
    autoFire: 'Авто-стрельба',
    language: 'Язык',
    touchControls: 'Сенсорное управление',
    touchAuto: 'Авто',
    touchAlways: 'Всегда',
    touchOff: 'Выкл',
    resetProgress: 'Сбросить прогресс',
    confirmReset: 'Точно сбросить?',
    cancel: 'Отмена',
    pause: 'ПАУЗА',
    resume: 'ПРОДОЛЖИТЬ',
    retry: 'ЕЩЁ РАЗ',
    worldMap: 'НА КАРТУ',
    victoryTitle: 'ПОБЕДА!',
    defeatTitle: 'ВЫ ПРОИГРАЛИ!',
    time: 'ВРЕМЯ',
    hpBonus: 'БОНУС HP',
    parries: 'ПАРИРОВАНИЯ',
    superUses: 'СУПЕР-УДАРЫ',
    skillLevel: 'СЛОЖНОСТЬ',
    grade: 'ОЦЕНКА',
    newBest: 'НОВЫЙ РЕКОРД!',
    controlsHint: 'Стрелки/WASD · Z/Пробел Прыжок (2×=Парир!) · X/F Огонь · Shift Рывок · V/E Супер · C Фиксация · Tab Смена оружия',
    jump: 'ПРЫЖОК',
    shoot: 'ОГОНЬ',
    dash: 'РЫВОК',
    exSuper: 'СУПЕР',
    on: 'ВКЛ',
    off: 'ВЫКЛ',
    collectionSub: 'Альбом персонажей, мавзолеев и наград',
    unlocked: 'Открыто',
    locked: 'Закрыто',
    creditsSub: 'Создано в золотых традициях мультфильмов 1930-х',
    bossProgress: 'Прогресс',
    score: 'Очки',
    combo: 'Комбо',
    coins: 'Монеты',
    buy: 'КУПИТЬ',
    equip: 'НАДЕТЬ',
    equipped: 'НАДЕТО',
    coop: '2P КООП',
    solo: '1P СОЛО',
    weapons: 'ОРУЖИЕ',
    charms: 'АМУЛЕТЫ',
    walkHint: 'Идите по острову (WASD / Стрелки / тап). Переключайте Острова I–III сверху!',
    soundCheck: 'Звук',
  },
  en: {
    play: 'PLAY',
    options: 'OPTIONS',
    collection: 'COLLECTION',
    credits: 'CREDITS',
    back: 'BACK',
    map: 'MAP',
    shop: 'SHOP',
    fight: 'FIGHT!',
    practice: 'START',
    enter: 'ENTER',
    difficulty: 'Difficulty',
    bestRank: 'Best Rank',
    notCleared: 'Not cleared yet',
    music: 'Music',
    sfx: 'Sound FX',
    filmGrain: 'Vintage Film Grain',
    autoFire: 'Auto-Fire',
    language: 'Language',
    touchControls: 'Touch Controls',
    touchAuto: 'Auto',
    touchAlways: 'Always On',
    touchOff: 'Off',
    resetProgress: 'Reset Progress',
    confirmReset: 'Confirm Reset?',
    cancel: 'Cancel',
    pause: 'PAUSED',
    resume: 'RESUME',
    retry: 'RETRY',
    worldMap: 'WORLD MAP',
    victoryTitle: 'VICTORY!',
    defeatTitle: 'YOU DIED!',
    time: 'TIME',
    hpBonus: 'HP BONUS',
    parries: 'PARRY',
    superUses: 'SUPER METER',
    skillLevel: 'SKILL LEVEL',
    grade: 'GRADE',
    newBest: 'NEW BEST!',
    controlsHint: 'Arrows/WASD · Z/Space Jump (2×=Parry!) · X/F Shoot · Shift Dash · V/E EX · C Lock Aim · Tab Switch Shot',
    jump: 'JUMP',
    shoot: 'SHOOT',
    dash: 'DASH',
    exSuper: 'SUPER',
    on: 'ON',
    off: 'OFF',
    collectionSub: 'Sketchbook, Mausoleums & Stamps',
    unlocked: 'Unlocked',
    locked: 'Locked',
    creditsSub: 'Crafted in the spirit of 1930s rubber-hose animation',
    bossProgress: 'Progress',
    score: 'Score',
    combo: 'Combo',
    coins: 'Coins',
    buy: 'BUY',
    equip: 'EQUIP',
    equipped: 'EQUIPPED',
    coop: '2P CO-OP',
    solo: '1P SOLO',
    weapons: 'WEAPONS',
    charms: 'CHARMS',
    walkHint: 'Walk the isle (WASD / Arrows / Tap). Switch Isles I–III at the top!',
    soundCheck: 'Sound',
  },
};

export interface BossContext {
  heroX: number;
  heroY: number;
  difficulty: Difficulty;
  speedMult: number;
  spawnProjectile: (p: Omit<EnemyProjectile, 'id'>) => void;
  spawnParticle: (p: Particle) => void;
  spawnText: (t: FloatingText) => void;
  shake: (amount: number) => void;
  playSfx: (name: string) => void;
  onPhaseChange: (phase: number) => void;
}

export interface BossController {
  readonly id: StageId;
  readonly maxHp: number;
  readonly phaseMarkers: number[];
  hp: number;
  phase: number;
  knockedOut: boolean;
  knockoutTimer: number;
  hitFlash: number;
  score: number;
  combo: number;
  isTimeUp?: boolean;
  update: (dt: number, ctx: BossContext) => void;
  draw: (ctx: CanvasRenderingContext2D, frameIndex: number, time: number) => void;
  getHitboxes: () => BossHitbox[];
  onHit: (damage: number, bx: number, by: number, ctx: BossContext) => boolean;
  onParry: (ctx: BossContext) => void;
  startKnockout: (ctx: BossContext) => void;
  getPhaseProgress: () => number;
}
