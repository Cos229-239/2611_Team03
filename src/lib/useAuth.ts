import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getCurrentSession, onAuthStateChange } from '@/lib/auth';

// what this hook hands back to any screen that uses it
export type UseAuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

// keeps track of who is logged in across web, ios, and android
export function useAuth(): UseAuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true); // true until we finish checking

  useEffect(() => {
    let mounted = true; // stops state updates if screen closes early

    // check if someone is already logged in when app opens
    void getCurrentSession().then((initialSession) => {
      if (!mounted) return;
      setSession(initialSession);
      setLoading(false);
    });

    // listen for login or logout changes and update automatically
    const unsubscribe = onAuthStateChange((nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setLoading(false);
    });

    // clean up listener when screen unmounts
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return {
    session,
    user: session?.user ?? null, // grab just the user info if logged in
    loading,
  };
}
