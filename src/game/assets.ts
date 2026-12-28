import { IsleId, StageId } from './types';

export const ASSET_PATHS = {
  titleBg: '/src/assets/images/bg_title_screen_1798485550631.jpg',
  isles: {
    1: '/src/assets/images/bg_world_map_1798485550854.jpg',
    2: '/src/assets/images/bg_isle_2_1798488218665.jpg',
    3: '/src/assets/images/bg_isle_3_1798488219850.jpg',
  } as Record<IsleId, string>,
  arenas: {
    kettleton: '/src/assets/images/bg_arena_kettle_1798485550642.jpg',
    velvet: '/src/assets/images/bg_arena_theater_1798485552140.jpg',
    barnacle: '/src/assets/images/bg_arena_harbor_1798485552359.jpg',
    carnival: '/src/assets/images/bg_arena_carnival_1798485554574.jpg',
    ringmaster: '/src/assets/images/bg_arena_circus_1798488220786.jpg',
    clockmaster: '/src/assets/images/bg_arena_clocktower_1798488220981.jpg',
    mausoleum_1: '/src/assets/images/bg_arena_mausoleum_1798488219323.jpg',
    mausoleum_2: '/src/assets/images/bg_arena_mausoleum_1798488219323.jpg',
    rungun_1: '/src/assets/images/bg_arena_rungun_1798488220185.jpg',
    rungun_2: '/src/assets/images/bg_arena_clocktower_1798488220981.jpg',
  } as Record<StageId, string>,
};

const imageCache = new Map<string, HTMLImageElement>();

export function getImage(src: string): HTMLImageElement | null {
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadAllImages(): void {
  getImage(ASSET_PATHS.titleBg);
  (Object.values(ASSET_PATHS.isles) as string[]).forEach((src) => getImage(src));
  (Object.values(ASSET_PATHS.arenas) as string[]).forEach((src) => getImage(src));
}
