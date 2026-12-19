import { useEffect, useRef } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useAuth } from '@/lib/useAuth';
import { useAppState } from '../moodiBrain/useAppState';
import { cancelLocalTaskReminders } from '@/lib/notifications';

export default function RootLayout() {
  // grab whoever is logged in rn
  const { user } = useAuth();
  const hydrateFromSupabase = useAppState((state) => state.hydrateFromSupabase);
  const fetchConnectedChildren = useAppState(
    (state) => state.fetchConnectedChildren
  );
  const clearAccountPhotoState = useAppState(
    (state) => state.clearAccountPhotoState
  );
  // keep track of last user so we dont double load or miss logouts
  const lastHydratedUserId = useRef<string | null>(null);
  const previousAuthenticatedUserId = useRef<string | null>(null);

  useEffect(() => {
    // if user switched or logged out wipe old photos and kill their reminders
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
    // no user means nothing to load
    if (!user?.id) {
      lastHydratedUserId.current = null;
      return;
    }
    // already loaded this user so skip
    if (lastHydratedUserId.current === user.id) return;

    // pull saved data and linked kids for this account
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

  return (
    // push app up when phone keyboard opens so inputs stay visible
    // ios uses padding android uses height
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Stack screenOptions={{ headerShown: false }} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  // fill whole screen
  flex: {
    flex: 1,
  },
});
