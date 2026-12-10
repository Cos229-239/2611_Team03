// src/components/tutorial/tutorialSteps.ts
// Onboarding screens 3-6 as data. Every targetId must match a registerTarget('...') id on the Oasis screen.
// Order follows the HUD top to bottom.

import type { TutorialStep } from './SpotlightProvider';

export const OASIS_TUTORIAL: TutorialStep[] = [
  {
    id: 'health',
    targetId: 'meter-health',
    text: 'Health. Missed deadlines wear it down. Food brings it back. Mochi is tougher than you think.',
  },
  {
    id: 'energy',
    targetId: 'meter-energy',
    text: 'Energy. Snacks keep Mochi going. Unlike some people I could mention.',
  },
  {
    id: 'mochi',
    targetId: 'mochi',
    text: "And this is Mochi. Mochi's face tells you how things are going, so keep an eye on it.",
  },
  {
    id: 'happiness',
    targetId: 'meter-happiness',
    text: 'Happiness goes up every time you actually finish something. A novel concept, I know.',
  },
  {
    id: 'bond',
    targetId: 'meter-bond',
    text: 'Bond. Show up, take care of Mochi, keep your commitments. The closer you are, the more you earn.',
  },
  {
    id: 'care',
    targetId: 'action-bar',
    text: 'Food for health, snacks for energy, Sleep when Mochi runs low. Grooming is coming soon.',
  },
  {
    id: 'closing',
    text: "Mochi's well-being is nurtured through the goals you set, the progress you make, and the commitments you keep.",
  },
];
