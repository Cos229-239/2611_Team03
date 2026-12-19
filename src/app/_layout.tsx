import { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { useAuth } from '@/lib/useAuth';
import { useAppState } from '../moodiBrain/useAppState';
import { cancelLocalTaskReminders } from '@/lib/notifications';

export default function RootLayout() {
  const { user } = useAuth();
  const hydrateFromSupabase = useAppState((state) => state.hydrateFromSupabase);
  const fetchConnectedChildren = useAppState(
    (state) => state.fetchConnectedChildren
  );
  const clearAccountPhotoState = useAppState(
    (state) => state.clearAccountPhotoState
  );
  const lastHydratedUserId = useRef<string | null>(null);
  const previousAuthenticatedUserId = useRef<string | null>(null);

  useEffect(() => {
    const previousUserId = previousAuthenticatedUserId.current;
    const currentUserId = user?.id ?? null;
    if (previousUserId && previousUserId !== currentUserId) {
      clearAccountPhotoState();
      void cancelLocalTaskReminders(previousUserId).catch((error: unknown) => {
        console.error('Could not cancel reminders for the previous account.', error);
      });
    }
    previousAuthenticatedUserId.current = currentUserId;
  }, [clearAccountPhotoState, user?.id]);

  useEffect(() => {
    if (!user?.id) {
      lastHydratedUserId.current = null;
      return;
    }
    if (lastHydratedUserId.current === user.id) return;

    lastHydratedUserId.current = user.id;
    void hydrateFromSupabase(user.id)
      .then(fetchConnectedChildren)
      .catch((error: unknown) => {
        if (lastHydratedUserId.current === user.id) {
          lastHydratedUserId.current = null;
        }
        console.error('Could not hydrate Moodi account state.', error);
      });
  }, [user?.id, fetchConnectedChildren, hydrateFromSupabase]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
