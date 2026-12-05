export type PremiumThemeId =
  | 'cyber_neon'
  | 'royal_gold'
  | 'sakura_zen'
  | 'aurora_frost'
  | 'magma_forge'
  | 'diamond_luxe';

export interface PremiumThemeSpec {
  id: PremiumThemeId;
  name: string;
  tagline: string;
  badge: string;
  cost: number;
  bgClass: string;
  boardFace: string;
  boardLip: string;
  boardBorder: string;
  boardShadow: string;
  dotColor: string;
  gridLineColor: string;
  arrowPalette: string[];
  arrowGlow: boolean;
  isDarkBoard: boolean;
}

export interface PremiumThemesStore {
  activeId: PremiumThemeId | null;
  unlockedIds: PremiumThemeId[];
}

const PREMIUM_THEMES_STORAGE_KEY = 'arrow_escape_premium_themes_v1';

export const PREMIUM_THEMES: PremiumThemeSpec[] = [
  {
    id: 'cyber_neon',
    name: 'Cyber Neon',
    tagline: 'Glowing Tokyo arcade dark board',
    badge: 'NEON GLOW',
    cost: 600,
    bgClass: 'premium-bg-cyber',
    boardFace: '#0B1120',
    boardLip: 'rgba(6, 182, 212, 0.78)',
    boardBorder: 'rgba(34, 211, 238, 0.92)',
    boardShadow: 'rgba(6, 182, 212, 0.35)',
    dotColor: 'rgba(56, 189, 248, 0.32)',
    gridLineColor: 'rgba(34, 211, 238, 0.18)',
    arrowPalette: ['#00F5FF', '#FF2E93', '#39FF14', '#FFE600', '#C084FC'],
    arrowGlow: true,
    isDarkBoard: true,
  },
  {
    id: 'royal_gold',
    name: 'Royal Gold',
    tagline: '24K luxury obsidian & champagne',
    badge: 'VIP LUXE',
    cost: 900,
    bgClass: 'premium-bg-royal',
    boardFace: '#111827',
    boardLip: 'rgba(217, 119, 6, 0.9)',
    boardBorder: 'rgba(250, 204, 21, 0.95)',
    boardShadow: 'rgba(234, 179, 8, 0.36)',
    dotColor: 'rgba(250, 204, 21, 0.28)',
    gridLineColor: 'rgba(250, 204, 21, 0.16)',
    arrowPalette: ['#FACC15', '#FDE68A', '#FB7185', '#34D399', '#60A5FA'],
    arrowGlow: true,
    isDarkBoard: true,
  },
  {
    id: 'sakura_zen',
    name: 'Sakura Zen',
    tagline: 'Kyoto spring blossom & rose ink',
    badge: 'SERENE',
    cost: 700,
    bgClass: 'premium-bg-sakura',
    boardFace: '#FFF7FA',
    boardLip: 'rgba(244, 114, 182, 0.78)',
    boardBorder: 'rgba(251, 207, 232, 0.98)',
    boardShadow: 'rgba(190, 24, 93, 0.24)',
    dotColor: 'rgba(244, 114, 182, 0.38)',
    gridLineColor: 'rgba(244, 114, 182, 0.18)',
    arrowPalette: ['#BE185D', '#FB7185', '#15803D', '#4338CA', '#9333EA'],
    arrowGlow: false,
    isDarkBoard: false,
  },
  {
    id: 'aurora_frost',
    name: 'Aurora Frost',
    tagline: 'Northern lights glacier glass',
    badge: 'AURORA',
    cost: 800,
    bgClass: 'premium-bg-aurora',
    boardFace: '#082032',
    boardLip: 'rgba(45, 212, 191, 0.78)',
    boardBorder: 'rgba(94, 234, 212, 0.92)',
    boardShadow: 'rgba(20, 184, 166, 0.34)',
    dotColor: 'rgba(94, 234, 212, 0.3)',
    gridLineColor: 'rgba(45, 212, 191, 0.18)',
    arrowPalette: ['#2DD4BF', '#38BDF8', '#C084FC', '#E0F2FE', '#4ADE80'],
    arrowGlow: true,
    isDarkBoard: true,
  },
  {
    id: 'magma_forge',
    name: 'Magma Forge',
    tagline: 'Molten volcanic dragon core',
    badge: 'FIERY',
    cost: 1000,
    bgClass: 'premium-bg-magma',
    boardFace: '#1C1014',
    boardLip: 'rgba(234, 88, 12, 0.88)',
    boardBorder: 'rgba(251, 146, 60, 0.94)',
    boardShadow: 'rgba(234, 88, 12, 0.38)',
    dotColor: 'rgba(251, 146, 60, 0.3)',
    gridLineColor: 'rgba(249, 115, 22, 0.18)',
    arrowPalette: ['#FF6B00', '#FFD000', '#FF2A54', '#E879F9', '#FB7185'],
    arrowGlow: true,
    isDarkBoard: true,
  },
  {
    id: 'diamond_luxe',
    name: 'Diamond Luxe',
    tagline: 'Prismatic pearl & sapphire shine',
    badge: 'PRISM',
    cost: 1200,
    bgClass: 'premium-bg-diamond',
    boardFace: '#F8FAFF',
    boardLip: 'rgba(129, 140, 248, 0.82)',
    boardBorder: 'rgba(199, 210, 254, 0.98)',
    boardShadow: 'rgba(79, 70, 229, 0.24)',
    dotColor: 'rgba(129, 140, 248, 0.36)',
    gridLineColor: 'rgba(99, 102, 241, 0.16)',
    arrowPalette: ['#2563EB', '#7C3AED', '#EC4899', '#0D9488', '#D97706'],
    arrowGlow: false,
    isDarkBoard: false,
  },
];

const PREMIUM_THEME_MAP: Record<PremiumThemeId, PremiumThemeSpec> =
  PREMIUM_THEMES.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<PremiumThemeId, PremiumThemeSpec>);

export function getPremiumThemeSpec(
  id: PremiumThemeId | null | undefined
): PremiumThemeSpec | null {
  if (!id) return null;
  return PREMIUM_THEME_MAP[id] ?? null;
}

export function loadPremiumThemesStore(): PremiumThemesStore {
  try {
    const raw = localStorage.getItem(PREMIUM_THEMES_STORAGE_KEY);
    if (!raw) return { activeId: null, unlockedIds: [] };
    const parsed = JSON.parse(raw) as Partial<PremiumThemesStore>;
    const unlockedIds = Array.isArray(parsed.unlockedIds)
      ? parsed.unlockedIds.filter(
          (id): id is PremiumThemeId =>
            typeof id === 'string' && id in PREMIUM_THEME_MAP
        )
      : [];
    const activeId =
      typeof parsed.activeId === 'string' &&
      parsed.activeId in PREMIUM_THEME_MAP &&
      unlockedIds.includes(parsed.activeId as PremiumThemeId)
        ? (parsed.activeId as PremiumThemeId)
        : null;
    return { activeId, unlockedIds };
  } catch {
    return { activeId: null, unlockedIds: [] };
  }
}

export function savePremiumThemesStore(store: PremiumThemesStore): void {
  try {
    localStorage.setItem(PREMIUM_THEMES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}
