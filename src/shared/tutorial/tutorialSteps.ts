// src/shared/tutorial/tutorialSteps.ts
// The Pet Oasis tutorial, one entry per step (one progress dot each).
// `targets`: every id listed lights up; the FIRST is the one Moodi's bubble points at.
// Every id must match a registerTarget('...') on the Oasis screen (or the InventoryPanel).

import type { TutorialStep } from './SpotlightProvider';

export const OASIS_TUTORIAL: TutorialStep[] = [
  {
    id: 'health',
    targets: ['meter-health', 'item-food'],
    stat: 'Health',
    gainedThrough: 'Consistent care, balanced routines, and food!',
    moodi: 'sit',
    moodiSide: 'left',
  },
  {
    id: 'energy',
    targets: ['meter-energy', 'meter-bond', 'sleep-button'],
    stat: 'Energy',
    gainedThrough: 'Rest, breaks, and a strong bond. (after all, Mochi grows with you!)',
    moodi: 'jump',
    moodiSide: 'right',
  },
  {
    id: 'happiness',
    targets: ['meter-happiness', 'meter-bond', 'item-snack'],
    stat: 'Happiness',
    gainedThrough: 'Completing objectives, a strong bond, and snacks!',
    moodi: 'wave',
    moodiSide: 'left',
  },
  {
    id: 'closing',
    targets: ['mochi'], // the bubble sits by Mochi, with no dimming
    dim: false,
    text: 'As you grow, achieve, and stay committed to yourself, so does',
    emphasis: 'Mochi. 💜',
    moodi: 'stand',
    moodiSide: 'left',
  },
];
