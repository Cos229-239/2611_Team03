// Shared design tokens for Moodi's unified purple & gold look across all screens
import { Platform } from 'react-native';

export const MOODI_THEME = {
  colors: {
    // Backgrounds & gradients 
    bgGradient: ['#24003D', '#351052', '#1A002E'] as const,
    bgDeep: '#24003D',
    surfaceDark: '#351052',

    // Bottom navigation bar
    navBar: '#5F2185',
    navBorder: '#6A0DAD',
    navActivePill: '#6A0DAD',
    navActiveBorder: '#FFD700',
    navText: '#E9D8FD',
    navTextActive: '#FFFFFF',
    navIconActive: '#FFD700',

    // Cards & containers
    cardBg: '#5F2185',
    cardBgHero: '#45106D',
    cardBgSoft: '#531778',
    cardBgHighlight: '#6A0DAD',
    cardBgLight: '#F8E3F4',
    cardBorder: '#6A0DAD',
    cardBorderHero: '#A64AE4',
    cardBorderHighlight: '#FFD700',

    // Buttons & accents
    primary: '#6A0DAD',
    primaryBorder: '#FFD700',
    gold: '#FFD700',
    goldBorder: '#FFF1A2',
    goldText: '#24003D',
    ghostBg: 'rgba(255, 255, 255, 0.1)',

    // Status & feedback
    success: '#B9F29B',
    successText: '#24003D',
    pillBg: '#E9D8FD',
    pillText: '#24003D',

    // Text hierarchy
    textPrimary: '#FFFFFF',
    textSecondary: '#F1DFFC',
    textMuted: '#E9D8FD',
    textLabel: '#E7C9F7',
    textDark: '#24003D',

    // Form inputs
    inputBg: 'rgba(255, 255, 255, 0.08)',
    inputBgLight: '#FFFFFF',
    inputBorderLight: '#CCCCCC',
  },
  radius: {
    hero: 26,
    card: 18,
    cardCompact: 16,
    button: 18,
    buttonCompact: 16,
    nav: 22,
    navPill: 16,
    pill: 999,
  },
  spacing: {
    screenPadding: 16,
    cardPadding: 16,
    heroPadding: 20,
    gap: 14,
  },
  layout: {
    maxContentWidth: Platform.select({ web: 700, default: 450 }),
    maxNavWidth: Platform.select({ web: 700, default: undefined }),
  },
  typography: {
    heroTitle: 34,
    screenTitle: 27,
    sectionTitle: 22,
    cardTitle: 20,
    button: 18,
    body: 15,
    label: 14,
    caption: 12,
    navLabel: 11,
  },
} as const;
