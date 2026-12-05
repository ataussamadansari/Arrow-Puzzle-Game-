import { ArrowThemeId, BgThemeId, MascotSkinId } from './types';

export type ShopArrowId =
  | ArrowThemeId
  | 'neon_volt'
  | 'royal_ruby'
  | 'mint_pastel';

export type ShopSkyId =
  | BgThemeId
  | 'golden_dusk'
  | 'ocean_abyss'
  | 'emerald_mist'
  | 'cotton_candy';

export interface MascotShopItem {
  id: MascotSkinId;
  label: string;
  cost: number; // 0 = Free
  badge?: string;
}

export interface ArrowShopItem {
  id: ShopArrowId;
  label: string;
  cost: number; // 0 = Free
  colors: string[];
  badge?: string;
}

export interface SkyShopItem {
  id: ShopSkyId;
  label: string;
  cost: number; // 0 = Free
  cssClass: string;
  badge?: string;
}

export interface ShopStore {
  unlockedMascots: MascotSkinId[];
  unlockedArrows: ShopArrowId[];
  unlockedSkies: ShopSkyId[];
  activeArrowId: ShopArrowId;
  activeSkyId: ShopSkyId;
}

const SHOP_STORAGE_KEY = 'arrow_escape_freemium_shop_v1';

export const MASCOT_SHOP_ITEMS: MascotShopItem[] = [
  { id: 'cyan', label: 'Aqua', cost: 0 },
  { id: 'cool_lime', label: 'Shades', cost: 0 },
  { id: 'star_purple', label: 'Starry', cost: 250, badge: 'PRO' },
  { id: 'rainbow', label: 'Rainbow', cost: 350, badge: 'PRO' },
  { id: 'heart_pink', label: 'Lovely', cost: 400, badge: 'VIP' },
  { id: 'golden', label: 'Golden', cost: 600, badge: 'GOLD' },
];

export const ARROW_SHOP_ITEMS: ArrowShopItem[] = [
  {
    id: 'behance',
    label: 'Violet Sky',
    cost: 0,
    colors: ['#6B3DF5', '#00CCF5', '#7B4BFF', '#4F46E5', '#15B8E6'],
  },
  {
    id: 'candy',
    label: 'Candy Pop',
    cost: 0,
    colors: ['#FF3E9D', '#00D2FF', '#9B51E0', '#FF9F1C', '#1DD182'],
  },
  {
    id: 'sunset',
    label: 'Sunset',
    cost: 200,
    badge: 'HOT',
    colors: ['#FF4D6D', '#FF8C42', '#9D4EDD', '#FF595E', '#FFB703'],
  },
  {
    id: 'lagoon',
    label: 'Lagoon',
    cost: 250,
    colors: ['#00B4D8', '#06D6A0', '#118AB2', '#0CB89E', '#3A86FF'],
  },
  {
    id: 'ink',
    label: 'Studio Ink',
    cost: 300,
    colors: ['#1E293B', '#2357B8', '#0E766E', '#B85D19', '#5643B8'],
  },
  {
    id: 'mint_pastel',
    label: 'Mint Pastel',
    cost: 350,
    badge: 'NEW',
    colors: ['#10B981', '#F472B6', '#38BDF8', '#A78BFA', '#FB923C'],
  },
  {
    id: 'neon_volt',
    label: 'Neon Volt',
    cost: 400,
    badge: 'PRO',
    colors: ['#00D9FF', '#FF1E8E', '#10E858', '#FFBE0B', '#8338EC'],
  },
  {
    id: 'royal_ruby',
    label: 'Royal Ruby',
    cost: 450,
    badge: 'VIP',
    colors: ['#E11D48', '#D97706', '#059669', '#4F46E5', '#9333EA'],
  },
];

export const SKY_SHOP_ITEMS: SkyShopItem[] = [
  { id: 'classic', label: 'Classic Sky', cost: 0, cssClass: 'sky-bg-classic' },
  { id: 'lagoon', label: 'Mint Lagoon', cost: 0, cssClass: 'sky-bg-lagoon' },
  {
    id: 'berry',
    label: 'Berry Pop',
    cost: 200,
    cssClass: 'sky-bg-berry',
  },
  {
    id: 'twilight',
    label: 'Twilight',
    cost: 250,
    cssClass: 'sky-bg-twilight',
  },
  {
    id: 'golden_dusk',
    label: 'Golden Dusk',
    cost: 350,
    badge: 'NEW',
    cssClass: 'sky-bg-golden-dusk',
  },
  {
    id: 'ocean_abyss',
    label: 'Ocean Abyss',
    cost: 400,
    badge: 'PRO',
    cssClass: 'sky-bg-ocean-abyss',
  },
  {
    id: 'emerald_mist',
    label: 'Emerald Mist',
    cost: 400,
    badge: 'PRO',
    cssClass: 'sky-bg-emerald-mist',
  },
  {
    id: 'cotton_candy',
    label: 'Cotton Candy',
    cost: 450,
    badge: 'VIP',
    cssClass: 'sky-bg-cotton-candy',
  },
];

export const FREE_MASCOT_IDS: MascotSkinId[] = MASCOT_SHOP_ITEMS.filter(
  (i) => i.cost === 0
).map((i) => i.id);

export const FREE_ARROW_IDS: ShopArrowId[] = ARROW_SHOP_ITEMS.filter(
  (i) => i.cost === 0
).map((i) => i.id);

export const FREE_SKY_IDS: ShopSkyId[] = SKY_SHOP_ITEMS.filter(
  (i) => i.cost === 0
).map((i) => i.id);

export function getArrowShopItem(id: ShopArrowId): ArrowShopItem {
  return ARROW_SHOP_ITEMS.find((i) => i.id === id) ?? ARROW_SHOP_ITEMS[0];
}

export function getSkyShopItem(id: ShopSkyId): SkyShopItem {
  return SKY_SHOP_ITEMS.find((i) => i.id === id) ?? SKY_SHOP_ITEMS[0];
}

export function toFirestoreArrowTheme(id: ShopArrowId): ArrowThemeId {
  if (
    id === 'behance' ||
    id === 'candy' ||
    id === 'sunset' ||
    id === 'lagoon' ||
    id === 'ink'
  ) {
    return id;
  }
  return 'behance';
}

export function toFirestoreBgTheme(id: ShopSkyId): BgThemeId {
  if (
    id === 'classic' ||
    id === 'berry' ||
    id === 'lagoon' ||
    id === 'twilight'
  ) {
    return id;
  }
  return 'classic';
}

export function loadShopStore(
  initialArrow: ArrowThemeId,
  initialSky: BgThemeId,
  hasGoldenSkin: boolean
): ShopStore {
  const defaultMascots: MascotSkinId[] = hasGoldenSkin
    ? [...FREE_MASCOT_IDS, 'golden']
    : [...FREE_MASCOT_IDS];

  try {
    const raw = localStorage.getItem(SHOP_STORAGE_KEY);
    if (!raw) {
      return {
        unlockedMascots: defaultMascots,
        unlockedArrows: Array.from(new Set([...FREE_ARROW_IDS])),
        unlockedSkies: Array.from(new Set([...FREE_SKY_IDS])),
        activeArrowId: FREE_ARROW_IDS.includes(initialArrow)
          ? initialArrow
          : 'behance',
        activeSkyId: FREE_SKY_IDS.includes(initialSky) ? initialSky : 'classic',
      };
    }
    const parsed = JSON.parse(raw) as Partial<ShopStore>;
    const unlockedMascots = Array.from(
      new Set<MascotSkinId>([
        ...defaultMascots,
        ...(Array.isArray(parsed.unlockedMascots)
          ? parsed.unlockedMascots
          : []),
      ])
    );
    const unlockedArrows = Array.from(
      new Set<ShopArrowId>([
        ...FREE_ARROW_IDS,
        ...(Array.isArray(parsed.unlockedArrows) ? parsed.unlockedArrows : []),
      ])
    );
    const unlockedSkies = Array.from(
      new Set<ShopSkyId>([
        ...FREE_SKY_IDS,
        ...(Array.isArray(parsed.unlockedSkies) ? parsed.unlockedSkies : []),
      ])
    );
    const activeArrowId: ShopArrowId =
      parsed.activeArrowId &&
      ARROW_SHOP_ITEMS.some((i) => i.id === parsed.activeArrowId) &&
      unlockedArrows.includes(parsed.activeArrowId)
        ? parsed.activeArrowId
        : 'behance';
    const activeSkyId: ShopSkyId =
      parsed.activeSkyId &&
      SKY_SHOP_ITEMS.some((i) => i.id === parsed.activeSkyId) &&
      unlockedSkies.includes(parsed.activeSkyId)
        ? parsed.activeSkyId
        : 'classic';

    return {
      unlockedMascots,
      unlockedArrows,
      unlockedSkies,
      activeArrowId,
      activeSkyId,
    };
  } catch {
    return {
      unlockedMascots: defaultMascots,
      unlockedArrows: [...FREE_ARROW_IDS],
      unlockedSkies: [...FREE_SKY_IDS],
      activeArrowId: 'behance',
      activeSkyId: 'classic',
    };
  }
}

export function saveShopStore(store: ShopStore): void {
  try {
    localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}
