// src/shared/tutorial/moodiPoses.ts
// Moodi's poses for the tutorial bubble. Transparent PNGs, roughly square.
// To add one: put the file at the path in the comment, then swap `undefined` for the require().
// The require() must point at a file that exists, or the bundler errors. Until then the bubble shows a "MOODI" label instead.

import type { ImageSourcePropType } from 'react-native';
import type { MoodiPose } from './SpotlightProvider';

export const MOODI_POSES: Record<MoodiPose, ImageSourcePropType | undefined> = {
  sit: require('../../../assets/images/pet-oasis/moodi/moodi-chill.png'),
  jump: require('../../../assets/images/pet-oasis/moodi/moodi-running.png'),
  wave: require('../../../assets/images/pet-oasis/moodi/moodi-blush.png'),
  stand: require('../../../assets/images/pet-oasis/moodi/moodi-default.png')
};
