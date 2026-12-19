import { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { useAuth } from '@/lib/useAuth';
import { useAppState } from '../moodiBrain/useAppState';

export default function RootLayout() {
  const { user } = useAuth();
  const hydrateFromSupabase = useAppState((state) => state.hydrateFromSupabase);
  const lastHydratedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!user?.id) {
      lastHydratedUserId.current = null;
      return;
    }
    if (lastHydratedUserId.current === user.id) return;

    lastHydratedUserId.current = user.id;
    void hydrateFromSupabase(user.id);
  }, [user?.id, hydrateFromSupabase]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
