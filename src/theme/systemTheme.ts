import type {
  LevelProgress,
  PlayerStats,
  RankInfo,
  StatKey,
  SystemInsight,
  ThemeAccent,
  ThemeMode,
} from '@/types/system';

export interface ThemePalette {
  mode: ThemeMode;
  accent: ThemeAccent;
  bg: string;
  bgElevated: string;
  card: string;
  cardElevated: string;
  cardPressed: string;

  // Layered translucent & frosted glass material tokens
  glassFill: string;
  glassFillStrong: string;
  glassFillInset: string;
  glassBorder: string;
  glassSpecular: string;
  glassSpecularFade: string;
  glassOrbA: string;
  glassOrbB: string;
  glassOrbC: string;
  glassBlurTint: 'light' | 'dark';

  border: string;
  borderStrong: string;
  borderViolet: string;
  borderSubtle: string;
  borderEmerald: string;
  borderRose: string;

  // Functional accent slots mapped to refined mineral accents
  cyan: string; // Active brand accent (default: Azure #007AFF)
  cyanSoft: string;
  violet: string; // iOS Indigo (Focus / Sleep)
  violetSoft: string;
  emerald: string; // iOS Emerald Mint (Growth / Done / Wealth)
  emeraldSoft: string;
  rose: string; // iOS Coral Rose (Slip / Outflow / Destructive)
  roseSoft: string;
  amber: string; // iOS Warm Amber (Bills / Caution / Streaks)
  amberSoft: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  onPrimary: string;
  overlay: string;
  tabBarBg: string;

  primaryGradient: [string, string];
  heroGradient: [string, string];
  cardGradient: [string, string];
  fabGradient: [string, string];
  pageGradient: [string, string];
  mascotTop: string;
  heroBorder: string;
}

export interface AccentPreset {
  key: ThemeAccent;
  label: string;
  swatch: string;
  lightPrimary: string;
  lightSoft: string;
  lightGradient: [string, string];
  lightHero: [string, string];
  lightHeroBorder: string;
  lightMascotTop: string;
  lightOrbA: string;
  lightOrbB: string;
  darkPrimary: string;
  darkSoft: string;
  darkGradient: [string, string];
  darkHero: [string, string];
  darkHeroBorder: string;
  darkMascotTop: string;
  darkOrbA: string;
  darkOrbB: string;
}

/**
 * 5 refined accent presets (preserving internal keys for backward compatibility).
 */
export const THEME_ACCENTS: AccentPreset[] = [
  {
    key: 'blue',
    label: 'Azure',
    swatch: '#007AFF',
    lightPrimary: '#007AFF',
    lightSoft: 'rgba(0, 122, 255, 0.11)',
    lightGradient: ['#3395FF', '#007AFF'],
    lightHero: ['rgba(255, 255, 255, 0.86)', 'rgba(241, 246, 255, 0.72)'],
    lightHeroBorder: 'rgba(0, 122, 255, 0.16)',
    lightMascotTop: '#5AA9FF',
    lightOrbA: 'rgba(56, 148, 255, 0.24)',
    lightOrbB: 'rgba(130, 118, 255, 0.17)',
    darkPrimary: '#4FA3FF',
    darkSoft: 'rgba(79, 163, 255, 0.17)',
    darkGradient: ['#6FB6FF', '#2F88F5'],
    darkHero: ['rgba(26, 36, 56, 0.76)', 'rgba(18, 24, 38, 0.68)'],
    darkHeroBorder: 'rgba(120, 180, 255, 0.22)',
    darkMascotTop: '#7CC0FF',
    darkOrbA: 'rgba(40, 128, 255, 0.22)',
    darkOrbB: 'rgba(98, 92, 230, 0.16)',
  },
  {
    key: 'sage',
    label: 'Mint',
    swatch: '#1B9A72',
    lightPrimary: '#1B9A72',
    lightSoft: 'rgba(27, 154, 114, 0.11)',
    lightGradient: ['#30B58B', '#1B9A72'],
    lightHero: ['rgba(255, 255, 255, 0.86)', 'rgba(240, 251, 247, 0.72)'],
    lightHeroBorder: 'rgba(27, 154, 114, 0.16)',
    lightMascotTop: '#49C29C',
    lightOrbA: 'rgba(48, 185, 140, 0.22)',
    lightOrbB: 'rgba(62, 164, 224, 0.16)',
    darkPrimary: '#4FD1A5',
    darkSoft: 'rgba(79, 209, 165, 0.16)',
    darkGradient: ['#6EE0B9', '#2FB88A'],
    darkHero: ['rgba(20, 38, 34, 0.76)', 'rgba(14, 26, 23, 0.68)'],
    darkHeroBorder: 'rgba(95, 220, 178, 0.22)',
    darkMascotTop: '#74DFBC',
    darkOrbA: 'rgba(40, 185, 140, 0.20)',
    darkOrbB: 'rgba(48, 140, 210, 0.15)',
  },
  {
    key: 'lavender',
    label: 'Indigo',
    swatch: '#5856D6',
    lightPrimary: '#5856D6',
    lightSoft: 'rgba(88, 86, 214, 0.11)',
    lightGradient: ['#7573E8', '#5856D6'],
    lightHero: ['rgba(255, 255, 255, 0.86)', 'rgba(245, 244, 255, 0.72)'],
    lightHeroBorder: 'rgba(88, 86, 214, 0.16)',
    lightMascotTop: '#8886EE',
    lightOrbA: 'rgba(110, 108, 240, 0.22)',
    lightOrbB: 'rgba(86, 168, 255, 0.16)',
    darkPrimary: '#8E8CFF',
    darkSoft: 'rgba(142, 140, 255, 0.18)',
    darkGradient: ['#A7A5FF', '#6D6AE8'],
    darkHero: ['rgba(28, 26, 52, 0.76)', 'rgba(18, 17, 36, 0.68)'],
    darkHeroBorder: 'rgba(155, 152, 255, 0.22)',
    darkMascotTop: '#ABA9FF',
    darkOrbA: 'rgba(110, 102, 245, 0.22)',
    darkOrbB: 'rgba(56, 140, 240, 0.15)',
  },
  {
    key: 'tangerine',
    label: 'Amber',
    swatch: '#D97736',
    lightPrimary: '#D97736',
    lightSoft: 'rgba(217, 119, 54, 0.11)',
    lightGradient: ['#EB9354', '#D97736'],
    lightHero: ['rgba(255, 255, 255, 0.86)', 'rgba(255, 246, 239, 0.72)'],
    lightHeroBorder: 'rgba(217, 119, 54, 0.17)',
    lightMascotTop: '#F0A46C',
    lightOrbA: 'rgba(244, 152, 86, 0.22)',
    lightOrbB: 'rgba(245, 196, 110, 0.17)',
    darkPrimary: '#F59F62',
    darkSoft: 'rgba(245, 159, 98, 0.17)',
    darkGradient: ['#FFB884', '#E07F3E'],
    darkHero: ['rgba(40, 28, 20, 0.76)', 'rgba(26, 18, 14, 0.68)'],
    darkHeroBorder: 'rgba(245, 168, 112, 0.22)',
    darkMascotTop: '#FFB884',
    darkOrbA: 'rgba(235, 132, 62, 0.20)',
    darkOrbB: 'rgba(210, 92, 128, 0.14)',
  },
  {
    key: 'coral',
    label: 'Coral',
    swatch: '#D9536F',
    lightPrimary: '#D9536F',
    lightSoft: 'rgba(217, 83, 111, 0.11)',
    lightGradient: ['#EB718B', '#D9536F'],
    lightHero: ['rgba(255, 255, 255, 0.86)', 'rgba(255, 243, 246, 0.72)'],
    lightHeroBorder: 'rgba(217, 83, 111, 0.16)',
    lightMascotTop: '#EE869C',
    lightOrbA: 'rgba(238, 108, 136, 0.20)',
    lightOrbB: 'rgba(164, 118, 245, 0.15)',
    darkPrimary: '#F4849C',
    darkSoft: 'rgba(244, 132, 156, 0.17)',
    darkGradient: ['#FFA0B4', '#D95D78'],
    darkHero: ['rgba(42, 22, 28, 0.76)', 'rgba(28, 15, 20, 0.68)'],
    darkHeroBorder: 'rgba(248, 148, 170, 0.22)',
    darkMascotTop: '#FFA0B4',
    darkOrbA: 'rgba(224, 86, 122, 0.20)',
    darkOrbB: 'rgba(130, 92, 224, 0.15)',
  },
];

export function getAccentPreset(accent: ThemeAccent = 'blue'): AccentPreset {
  return THEME_ACCENTS.find((p) => p.key === accent) ?? THEME_ACCENTS[0];
}

function buildLightPalette(accent: ThemeAccent = 'blue'): ThemePalette {
  const preset = getAccentPreset(accent);
  return {
    mode: 'light',
    accent: preset.key,
    bg: '#EEF3FA', // Luminous frosted sky-alabaster canvas
    bgElevated: '#ECEFF5', // Crisp iOS grouped fill
    card: '#FFFFFF', // 100% solid crisp card — ZERO bleed-through on Android or iOS
    cardElevated: '#F5F7FC',
    cardPressed: '#E8EEF6',

    glassFill: '#FFFFFF',
    glassFillStrong: '#FFFFFF',
    glassFillInset: '#EEF1F6',
    glassBorder: 'rgba(255, 255, 255, 0.96)',
    glassSpecular: 'rgba(255, 255, 255, 0.92)',
    glassSpecularFade: 'rgba(255, 255, 255, 0.0)',
    glassOrbA: preset.lightOrbA,
    glassOrbB: preset.lightOrbB,
    glassOrbC: 'rgba(52, 199, 139, 0.14)',
    glassBlurTint: 'light',

    border: 'rgba(15, 23, 42, 0.09)',
    borderStrong: 'rgba(15, 23, 42, 0.16)',
    borderViolet: 'rgba(88, 86, 214, 0.24)',
    borderSubtle: 'rgba(15, 23, 42, 0.065)',
    borderEmerald: 'rgba(27, 154, 114, 0.28)',
    borderRose: 'rgba(220, 68, 76, 0.28)',

    cyan: preset.lightPrimary,
    cyanSoft: preset.lightSoft,
    violet: '#5856D6',
    violetSoft: 'rgba(88, 86, 214, 0.11)',
    emerald: '#1B9A72',
    emeraldSoft: 'rgba(27, 154, 114, 0.11)',
    rose: '#D9434F',
    roseSoft: 'rgba(217, 67, 79, 0.10)',
    amber: '#C48324',
    amberSoft: 'rgba(196, 131, 36, 0.12)',

    textPrimary: '#101622',
    textSecondary: '#4E5B6E',
    textMuted: '#7B8798',
    onPrimary: '#FFFFFF',
    overlay: 'rgba(10, 15, 28, 0.54)',
    tabBarBg: '#FFFFFF',

    primaryGradient: preset.lightGradient,
    heroGradient: ['#FFFFFF', '#F3F7FE'],
    cardGradient: ['#FFFFFF', '#FAFCFF'],
    fabGradient: preset.lightGradient,
    pageGradient: ['#EBF1FA', '#F6F8FC'],
    mascotTop: preset.lightMascotTop,
    heroBorder: preset.lightHeroBorder,
  };
}

function buildDarkPalette(accent: ThemeAccent = 'blue', oledBlack = false): ThemePalette {
  const preset = getAccentPreset(accent);
  return {
    mode: 'dark',
    accent: preset.key,
    bg: oledBlack ? '#000000' : '#080B12', // Pure AMOLED true black or Midnight Obsidian
    bgElevated: oledBlack ? '#151922' : '#1F2636',
    card: oledBlack ? '#0C0F16' : '#141925', // 100% solid elevated card — ZERO bleed-through
    cardElevated: oledBlack ? '#141822' : '#1C2333',
    cardPressed: oledBlack ? '#1C2230' : '#252E42',

    glassFill: oledBlack ? '#0C0F16' : '#141925',
    glassFillStrong: oledBlack ? '#10141D' : '#161C2A',
    glassFillInset: oledBlack ? '#151A24' : '#1E2535',
    glassBorder: oledBlack ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.14)',
    glassSpecular: oledBlack ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.11)',
    glassSpecularFade: 'rgba(255, 255, 255, 0.0)',
    glassOrbA: oledBlack ? 'rgba(0, 0, 0, 0)' : preset.darkOrbA,
    glassOrbB: oledBlack ? 'rgba(0, 0, 0, 0)' : preset.darkOrbB,
    glassOrbC: oledBlack ? 'rgba(0, 0, 0, 0)' : 'rgba(42, 185, 138, 0.12)',
    glassBlurTint: 'dark',

    border: 'rgba(255, 255, 255, 0.10)',
    borderStrong: 'rgba(255, 255, 255, 0.19)',
    borderViolet: 'rgba(142, 140, 255, 0.28)',
    borderSubtle: 'rgba(255, 255, 255, 0.07)',
    borderEmerald: 'rgba(79, 209, 165, 0.28)',
    borderRose: 'rgba(255, 108, 118, 0.28)',

    cyan: preset.darkPrimary,
    cyanSoft: preset.darkSoft,
    violet: '#9B99FF',
    violetSoft: 'rgba(155, 153, 255, 0.16)',
    emerald: '#4FD1A5',
    emeraldSoft: 'rgba(79, 209, 165, 0.15)',
    rose: '#FF707A',
    roseSoft: 'rgba(255, 112, 122, 0.15)',
    amber: '#F2B85E',
    amberSoft: 'rgba(242, 184, 94, 0.16)',

    textPrimary: '#F5F7FC',
    textSecondary: '#A2AEC0',
    textMuted: '#6D7A8E',
    onPrimary: '#08101C',
    overlay: oledBlack ? 'rgba(0, 0, 0, 0.86)' : 'rgba(2, 4, 10, 0.78)',
    tabBarBg: oledBlack ? '#0C0F16' : '#141925',

    primaryGradient: preset.darkGradient,
    heroGradient: oledBlack ? ['#111622', '#0B0E16'] : ['#1B2234', '#131826'],
    cardGradient: oledBlack ? ['#0E121A', '#0A0D14'] : ['#171D2B', '#131825'],
    fabGradient: preset.darkGradient,
    pageGradient: oledBlack ? ['#000000', '#04060A'] : ['#080B12', '#0D1220'],
    mascotTop: preset.darkMascotTop,
    heroBorder: preset.darkHeroBorder,
  };
}

export const LIGHT_PALETTE: ThemePalette = buildLightPalette('blue');
export const DARK_PALETTE: ThemePalette = buildDarkPalette('blue');

export function getPalette(
  mode: ThemeMode,
  accent: ThemeAccent = 'blue',
  oledBlack = false,
): ThemePalette {
  return mode === 'dark'
    ? buildDarkPalette(accent, oledBlack)
    : buildLightPalette(accent);
}

export const SYSTEM_COLORS = LIGHT_PALETTE;

export const SYSTEM_GRADIENTS = {
  primary: LIGHT_PALETTE.primaryGradient,
  cyanGlow: ['rgba(0, 122, 255, 0.16)', 'rgba(0, 122, 255, 0.04)'] as [string, string],
  hudCard: LIGHT_PALETTE.heroGradient,
  success: ['#30B58B', '#1B9A72'] as [string, string],
  danger: ['#EA5C67', '#D9434F'] as [string, string],
  pageBg: LIGHT_PALETTE.pageGradient,
  fab: LIGHT_PALETTE.fabGradient,
} as const;

export const STAT_KEYS: StatKey[] = ['STR', 'INT', 'VIT', 'DIS', 'FIN'];

export interface StatMeta {
  key: StatKey;
  label: string;
  color: string;
  bg: string;
  border: string;
}

/**
 * Refined iOS system pigment coding for the 5 real-life areas.
 */
export const STAT_META: Record<StatKey, StatMeta> = {
  STR: {
    key: 'STR',
    label: 'Body',
    color: '#D96B43',
    bg: 'rgba(217, 107, 67, 0.12)',
    border: 'rgba(217, 107, 67, 0.24)',
  },
  INT: {
    key: 'INT',
    label: 'Mind',
    color: '#007AFF',
    bg: 'rgba(0, 122, 255, 0.11)',
    border: 'rgba(0, 122, 255, 0.22)',
  },
  VIT: {
    key: 'VIT',
    label: 'Health',
    color: '#1B9A72',
    bg: 'rgba(27, 154, 114, 0.12)',
    border: 'rgba(27, 154, 114, 0.24)',
  },
  DIS: {
    key: 'DIS',
    label: 'Habits',
    color: '#5856D6',
    bg: 'rgba(88, 86, 214, 0.11)',
    border: 'rgba(88, 86, 214, 0.22)',
  },
  FIN: {
    key: 'FIN',
    label: 'Money',
    color: '#C48324',
    bg: 'rgba(196, 131, 36, 0.12)',
    border: 'rgba(196, 131, 36, 0.24)',
  },
};

export const RANKS: RankInfo[] = [
  {
    tier: 'BRONZE',
    title: 'Starter',
    minLevel: 1,
    color: '#9C7355',
    glowColor: 'rgba(156, 115, 85, 0.18)',
    gradient: ['#B88F71', '#9C7355'],
    badgeBg: 'rgba(156, 115, 85, 0.12)',
  },
  {
    tier: 'SILVER',
    title: 'Builder',
    minLevel: 5,
    color: '#6C7A89',
    glowColor: 'rgba(108, 122, 137, 0.18)',
    gradient: ['#8D9BA8', '#6C7A89'],
    badgeBg: 'rgba(108, 122, 137, 0.12)',
  },
  {
    tier: 'GOLD',
    title: 'Consistent',
    minLevel: 10,
    color: '#C48324',
    glowColor: 'rgba(196, 131, 36, 0.20)',
    gradient: ['#DF9E3C', '#C48324'],
    badgeBg: 'rgba(196, 131, 36, 0.13)',
  },
  {
    tier: 'PLATINUM',
    title: 'Focused',
    minLevel: 18,
    color: '#007AFF',
    glowColor: 'rgba(0, 122, 255, 0.20)',
    gradient: ['#3A9AFF', '#007AFF'],
    badgeBg: 'rgba(0, 122, 255, 0.12)',
  },
  {
    tier: 'EMERALD',
    title: 'Disciplined',
    minLevel: 28,
    color: '#1B9A72',
    glowColor: 'rgba(27, 154, 114, 0.20)',
    gradient: ['#34BC92', '#1B9A72'],
    badgeBg: 'rgba(27, 154, 114, 0.12)',
  },
  {
    tier: 'DIAMOND',
    title: 'Veteran',
    minLevel: 40,
    color: '#5856D6',
    glowColor: 'rgba(88, 86, 214, 0.20)',
    gradient: ['#7B79ED', '#5856D6'],
    badgeBg: 'rgba(88, 86, 214, 0.12)',
  },
  {
    tier: 'MASTER',
    title: 'Master',
    minLevel: 55,
    color: '#D9536F',
    glowColor: 'rgba(217, 83, 111, 0.22)',
    gradient: ['#EC7790', '#D9536F'],
    badgeBg: 'rgba(217, 83, 111, 0.13)',
  },
];

export function getXpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 45;
}

export function getRankForLevel(level: number): {
  rank: RankInfo;
  nextRank: RankInfo | null;
  levelsToNextRank: number | null;
} {
  let rankIndex = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (level >= RANKS[i].minLevel) {
      rankIndex = i;
    }
  }
  const rank = RANKS[rankIndex];
  const nextRank = rankIndex < RANKS.length - 1 ? RANKS[rankIndex + 1] : null;
  const levelsToNextRank = nextRank ? Math.max(0, nextRank.minLevel - level) : null;
  return { rank, nextRank, levelsToNextRank };
}

export function getLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeXp;
  let consumed = 0;
  let needed = getXpForNextLevel(level);

  while (remaining >= needed && level < 999) {
    remaining -= needed;
    consumed += needed;
    level += 1;
    needed = getXpForNextLevel(level);
  }

  const progress = needed > 0 ? Math.min(1, Math.max(0, remaining / needed)) : 1;
  const { rank, nextRank, levelsToNextRank } = getRankForLevel(level);

  return {
    level,
    currentXp: remaining,
    xpForNextLevel: needed,
    totalXpForCurrentLevel: consumed,
    progress,
    rank,
    nextRank,
    levelsToNextRank,
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, daysBack: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - daysBack);
  return getLocalDateKey(date);
}

export function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getDynamicInsight(params: {
  completedToday: number;
  totalHabits: number;
  avoidedToday: number;
  slippedToday: number;
  bestStreak: number;
  totalXp: number;
  stats: PlayerStats;
  palette?: ThemePalette;
}): SystemInsight {
  const {
    completedToday,
    totalHabits,
    avoidedToday,
    slippedToday,
    bestStreak,
    totalXp,
    stats,
    palette = LIGHT_PALETTE,
  } = params;

  const totalActions = completedToday + avoidedToday;

  let topStat: StatKey = 'DIS';
  let topValue = -1;
  for (const key of STAT_KEYS) {
    if (stats[key] > topValue) {
      topValue = stats[key];
      topStat = key;
    }
  }

  if (totalHabits > 0 && completedToday === totalHabits && slippedToday === 0) {
    return {
      badge: 'Top 5%',
      headline: 'Every daily habit completed.',
      subtext: 'Deliberate consistency compounds faster than intensity.',
      accent: palette.emerald,
    };
  }

  if (bestStreak >= 7) {
    return {
      badge: 'Top 8%',
      headline: `${bestStreak}-day streak holding strong.`,
      subtext: 'Quiet discipline every day beats bursts of motivation.',
      accent: palette.cyan,
    };
  }

  if (avoidedToday >= 2 && slippedToday === 0) {
    return {
      badge: 'Composed',
      headline: `${avoidedToday} distractions skipped today.`,
      subtext: 'Your attention is your rarest resource.',
      accent: palette.violet,
    };
  }

  if (slippedToday > 0 && totalActions === 0) {
    return {
      badge: 'Reset',
      headline: 'Reset cleanly and move forward.',
      subtext: 'One slip never defines the week. Clear one small step.',
      accent: palette.amber,
    };
  }

  if (totalActions >= 3) {
    return {
      badge: 'In rhythm',
      headline: `${totalActions} deliberate actions logged.`,
      subtext: `${STAT_META[topStat].label} is leading right now.`,
      accent: palette.cyan,
    };
  }

  if (totalXp === 0) {
    return {
      badge: 'Start',
      headline: 'Begin with one meaningful action.',
      subtext: 'Show up 5 days a week to build lasting momentum.',
      accent: palette.cyan,
    };
  }

  return {
    badge: 'Steady',
    headline: `${completedToday} of ${totalHabits} habits complete.`,
    subtext: `Leading area: ${STAT_META[topStat].label}. Keep the pace calm.`,
    accent: palette.violet,
  };
}

export const SYSTEM_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const SYSTEM_RADIUS = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 26,
  pill: 999,
} as const;

/** Soft ambient card elevation — crisp floating depth without heavy shadows. */
export function cardElevation(mode: ThemeMode) {
  return mode === 'light'
    ? {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.065,
        shadowRadius: 20,
        elevation: 3,
      }
    : {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.36,
        shadowRadius: 18,
        elevation: 4,
      };
}
