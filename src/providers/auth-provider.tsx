import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from '@/lib/supabase';

type AuthContextValue = {
  session: Session | null;
  isLoading: boolean;
  hasRecoveryAccess: boolean;
  markRecovery: () => void;
  clearRecovery: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasRecoveryAccess, setHasRecoveryAccess] = useState(false);

  const markRecovery = useCallback(() => {
    setHasRecoveryAccess(true);
  }, []);

  const clearRecovery = useCallback(() => {
    setHasRecoveryAccess(false);
  }, []);

  useEffect(() => {
    let active = true;
    let authEventReceived = false;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && !authEventReceived) {
          setSession(data.session);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) {
        return;
      }
      authEventReceived = true;
      setSession(nextSession);
      setIsLoading(false);
      if (!nextSession) {
        setHasRecoveryAccess(false);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      throw error;
    }
    setHasRecoveryAccess(false);
  }, []);

  const value = useMemo(
    () => ({
      isLoading,
      session,
      hasRecoveryAccess,
      markRecovery,
      clearRecovery,
      signOut,
    }),
    [isLoading, session, hasRecoveryAccess, markRecovery, clearRecovery, signOut]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }

  return value;
}
