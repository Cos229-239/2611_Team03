// src/theme/art.ts
// Every image the HUD uses, in one registry.
// To add art: put the file at the path in the comment, then replace `undefined` with the require().
// The require() must point to a file that exists, or the bundler errors. Until then, the emoji fallback shows.

import type { ImageSourcePropType } from 'react-native';
import type { MochiMood } from '../../game/mochiBrain/mood';

export const MOCHI_BY_MOOD: Record<MochiMood, ImageSourcePropType | undefined> = {
  happy:     require('../../../assets/images/pet-oasis/mochi/mochi-happy-1.png'),
  idle:      require('../../../assets/images/pet-oasis/mochi/mochi-idle-1.png'),
  sad:       require('../../../assets/images/pet-oasis/mochi/mochi-sad-1.png'),
  sleeping:  require('../../../assets/images/pet-oasis/mochi/mochi-sleeping-1.png'),
  sick:      undefined, // require('../../assets/images/pet-oasis/mochi/mochi-sick-1.png')
};

export type ArtKey =
  | 'mochi'
  | 'heart'
  | 'energy'
  | 'happyFace'
  | 'bondHands'
  | 'food'
  | 'snack'
  | 'brush'
  | 'sleepBubble'
  | 'sparkle'
  | 'gear';

export const ART: Record<ArtKey, ImageSourcePropType | undefined> = {
  mochi:     require('../../../assets/images/pet-oasis/mochi/mochi-idle-1.png'),
  heart:     require('../../../assets/images/pet-oasis/hud/health.png'),
  energy:    require('../../../assets/images/pet-oasis/hud/energy.png'),
  happyFace: require('../../../assets/images/pet-oasis/hud/happiness-face-happy.png'), 
  bondHands: undefined, //   require('../../assets/images/hud/bond-hands.png')
  food:      require('../../../assets/images/pet-oasis/hud/food-item.png'),
  snack:     require('../../../assets/images/pet-oasis/hud/snack-item.png'),
  brush: undefined, //       require('../../assets/images/hud/brush.png')
  sleepBubble: undefined, // require('../../assets/images/hud/sleep-bubble.png')
  sparkle: undefined, //     require('../../assets/images/hud/sparkle.png')
  gear:    undefined, //  require('../../../assets/images/shared/settings-icon.png')
};

export const ART_FALLBACK: Record<ArtKey, string> = {
  mochi: '(• ‿ •)',
  heart: '❤️',
  energy: '⚡',
  happyFace: '😊',
  bondHands: '🫶',
  food: '🥣',
  snack: '🪱',
  brush: '🪮',
  sleepBubble: '💤',
  sparkle: '✦',
  gear: '⚙️',
};
