// src/shared/lib/onboarding.ts
// Remembers how far this device has gotten through first-time onboarding. Local only, no auth needed.
//   intro    = the Moodi + Mochi intro screens (/onboarding)
//   tutorial = the Pet Oasis spotlight tutorial

import AsyncStorage from '@react-native-async-storage/async-storage';

const INTRO_KEY = 'moodi.introSeen';
const TUTORIAL_KEY = 'moodi.tutorialSeen';

export async function hasSeenIntro(): Promise<boolean> {
  return (await AsyncStorage.getItem(INTRO_KEY)) === 'true';
}

export async function markIntroSeen(): Promise<void> {
  await AsyncStorage.setItem(INTRO_KEY, 'true');
}

export async function hasSeenTutorial(): Promise<boolean> {
  return (await AsyncStorage.getItem(TUTORIAL_KEY)) === 'true';
}

export async function markTutorialSeen(): Promise<void> {
  await AsyncStorage.setItem(TUTORIAL_KEY, 'true');
}

// Handy while developing: call this to replay the intro AND the tutorial.
export async function resetOnboarding(): Promise<void> {
  await AsyncStorage.removeItem(INTRO_KEY);
  await AsyncStorage.removeItem(TUTORIAL_KEY);
}

// Kept for anything that still calls the old name.
export const resetTutorial = resetOnboarding;
