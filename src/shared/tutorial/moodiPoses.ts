// src/shared/tutorial/moodiPoses.ts
// Moodi's poses for the tutorial bubble. Transparent PNGs, roughly square.
// To add one: put the file at the path in the comment, then swap `undefined` for the require().
// The require() must point at a file that exists, or the bundler errors. Until then the bubble shows a "MOODI" label instead.

import type { ImageSourcePropType } from 'react-native';
import type { MoodiPose } from './SpotlightProvider';

export const MOODI_POSES: Record<MoodiPose, ImageSourcePropType | undefined> = {
  sit: undefined, //   require('../../../assets/images/tutorial/moodi-sit.png')
  jump: undefined, //  require('../../../assets/images/tutorial/moodi-jump.png')
  wave: undefined, //  require('../../../assets/images/tutorial/moodi-wave.png')
  stand: undefined, // require('../../../assets/images/tutorial/moodi-stand.png')
};
