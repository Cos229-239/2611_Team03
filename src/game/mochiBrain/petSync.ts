// src/game/mochiBrain/petSync.ts
// Saves Mochi to Supabase (public.pet_state). Loading already exists: useAppState.hydrateFromSupabase.
// The team's useAppState is THE pet (stats + treat wallet + streak). Until now it read pet_state on
// sign-in but never wrote it back, so every change lived on one device only. This fills that gap.
//
//   startPetSaving(userId)  call AFTER hydrateFromSupabase finishes (see src/app/_layout.tsx), so the
//                           device copy can never overwrite the server before it has loaded.
//                           Saves once right away (creates the row on a first sign-in), then
//                           half a second after any pet change, and right away when the app is backgrounded.
//   stopPetSaving()         call on sign-out.

import { AppState } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAppState } from '../../moodiBrain/useAppState';

const SAVE_DELAY_MS = 500;

let stopCurrent: (() => void) | null = null;

export function startPetSaving(userId: string): void {
  stopPetSaving();

  let timer: ReturnType<typeof setTimeout> | null = null;

  const saveNow = async () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    const { petStats, petSync } = useAppState.getState();
    const { error } = await supabase.from('pet_state').upsert(
      {
        user_id: userId,
        health: petStats.health,
        happiness: petStats.happiness,
        energy: petStats.energy,
        bond: petStats.bond,
        treats_balance: petSync.treatsBalance,
        streak_days: petSync.streakDays,
        is_streak_active: petSync.isStreakActive,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
    // The device copy keeps the change and the next change retries, so a failed save loses nothing.
    if (error) console.warn('Pet save failed:', error.message);
  };

  const stopStore = useAppState.subscribe((s, prev) => {
    if (s.petStats === prev.petStats && s.petSync === prev.petSync) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void saveNow(), SAVE_DELAY_MS);
  });

  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active') void saveNow();
  });

  void saveNow();

  stopCurrent = () => {
    stopStore();
    appState.remove();
    if (timer) {
      clearTimeout(timer);
      void saveNow(); // don't lose a change that was still waiting
    }
  };
}

export function stopPetSaving(): void {
  stopCurrent?.();
  stopCurrent = null;
}
