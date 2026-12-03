// Shared design tokens so cards, buttons, and backgrounds match across all Moodi screens
export const MOODI_THEME = {
  colors: {
    bgGradient: ['#1a0b3d', '#2b1261', '#120726'] as const,
    bgDeep: '#120726',
    navBar: '#2A093F',
    navActivePill: '#A935DD',
    cardBg: 'rgba(40, 22, 80, 0.9)',
    cardBgSoft: 'rgba(40, 22, 80, 0.65)',
    cardBorder: 'rgba(201, 167, 255, 0.35)',
    primary: '#8b5cf6',
    gold: '#FFD33D',
    goldText: '#44135D',
    success: '#10b981',
    textPrimary: '#FFFFFF',
    textSecondary: '#E2D9F3',
    textMuted: '#c9a7ff',
    inputBg: 'rgba(255, 255, 255, 0.08)',
  },
  radius: {
    card: 18,
    button: 16,
    pill: 999,
    nav: 24,
  },
  spacing: {
    screenPadding: 18,
    cardPadding: 16,
    gap: 12,
  },
} as const;