// src/theme/theme.ts
// One place for the HUD look. Change a color here and every component follows.

export const colors = {
  bg: '#120726',
  panel: 'rgba(28, 20, 58, 0.88)',
  panelDeep: 'rgba(20, 14, 44, 0.95)',
  frame: 'rgba(185, 163, 255, 0.8)',
  frameSoft: 'rgba(185, 163, 255, 0.35)',
  track: 'rgba(0, 0, 0, 0.35)',
  label: '#ddd0ff',
  value: '#c9bdf2',
  title: '#ffb8ea',
  accent: '#b388ff',
  mint: '#8ff5d6',
};

// Leave undefined to use the system font. After loading custom fonts (see _layout), put their names here.
export const fonts: { display?: string; hud?: string } = {
  display: 'Fredoka_700Bold', // e.g. 'Fredoka_700Bold' for the "Mochi" title
  hud: undefined, // e.g. 'Orbitron_700Bold' for CORE VITALS / labels
};

// Portrait design frame is 440px wide (phones). Landscape (laptop/desktop) caps at maxWidthWide and centers.
export const LAYOUT = {
  maxWidth: 440,
  maxWidthWide: 1280,
  // Space kept clear at the bottom for the nav bar. Set to 0 if the tab bar already takes its own space.
  navBarSpace: 0,
};
