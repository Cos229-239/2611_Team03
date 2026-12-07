// Shared design tokens aligned with Moodi's unified royal-plum & gold UI system
export const MOODI_THEME = {
  colors: {
    // Backgrounds & gradients
    bgGradient: ['#24003D', '#351052', '#1A002E'] as const,
    bgDeep: '#24003D',
    surfaceDark: '#351052',

    // Bottom navigation bar
    navBar: '#2A093F',
    navActivePill: '#A935DD',
    navText: '#E3CFEA',
    navTextActive: '#FFFFFF',

    // Cards & containers
    cardBg: '#5F2185',
    cardBgHero: '#45106D',
    cardBgSoft: '#531778',
    cardBgHighlight: '#8B2FC9',
    cardBgLight: '#F8E3F4',
    cardBorder: '#B762E3',
    cardBorderHero: '#A64AE4',
    cardBorderHighlight: '#D9A3FF',

    // Buttons & accents
    primary: '#7B2CBF',
    primaryBorder: '#FFD33D',
    gold: '#FFD33D',
    goldBorder: '#FFF1A2',
    goldText: '#44135D',
    ghostBg: 'rgba(255, 255, 255, 0.1)',

    // Status & feedback
    success: '#B9F29B',
    successText: '#321143',
    pillBg: '#E8C7F6',
    pillText: '#321143',

    // Text hierarchy
    textPrimary: '#FFFFFF',
    textSecondary: '#F1DFFC',
    textMuted: '#E8D7F2',
    textLabel: '#E7C9F7',
    textDark: '#42145E',

    // Form inputs
    inputBg: 'rgba(255, 255, 255, 0.08)',
  },
  radius: {
    hero: 26,
    card: 24,
    cardCompact: 22,
    button: 20,
    buttonCompact: 17,
    nav: 24,
    navPill: 20,
    pill: 999,
  },
  spacing: {
    screenPadding: 16,
    cardPadding: 16,
    heroPadding: 20,
    gap: 14,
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
    navLabel: 10,
  },
} as const;
