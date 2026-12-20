import { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { useAuth } from '@/lib/useAuth';
import { useAppState } from '../moodiBrain/useAppState';
import { startPetSaving, stopPetSaving } from '../game/mochiBrain/petSync'; // NEW

export default function RootLayout() {
  const { user } = useAuth();
  const hydrateFromSupabase = useAppState((state) => state.hydrateFromSupabase);
  const lastHydratedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!user?.id) {
      lastHydratedUserId.current = null;
      stopPetSaving(); // NEW: signed out, so stop saving
      return;
    }
    if (lastHydratedUserId.current === user.id) return;

    lastHydratedUserId.current = user.id;
    const id = user.id; // NEW
    void hydrateFromSupabase(id).then(() => startPetSaving(id)); // CHANGED: load first, then start saving
  }, [user?.id, hydrateFromSupabase]);

  return <Stack screenOptions={{ headerShown: false }} />;
}