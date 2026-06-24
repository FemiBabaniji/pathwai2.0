"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { buildAuthCallbackUrl } from "@/lib/auth/redirect";

let cachedUser: User | null | undefined;
let cachedUserPromise: Promise<User | null> | null = null;

type AuthState = {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
};

type UseAuthOptions = {
  disableInitialLoad?: boolean;
};

type UseAuthReturn = AuthState & {
  signInWithEmail: (email: string, redirectTo?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

export function useAuth(options: UseAuthOptions = {}): UseAuthReturn {
  const [user, setUser] = useState<User | null>(cachedUser ?? null);
  const [isLoading, setIsLoading] = useState(() => (
    !options.disableInitialLoad && cachedUser === undefined
  ));

  const supabase = createClient();

  const readCurrentUser = useCallback(async () => {
    if (cachedUser !== undefined) {
      return cachedUser;
    }

    if (!cachedUserPromise) {
      cachedUserPromise = supabase.auth.getUser().then(({ data: { user: nextUser } }) => {
        cachedUser = nextUser;
        return nextUser;
      }).finally(() => {
        cachedUserPromise = null;
      });
    }

    return cachedUserPromise;
  }, [supabase.auth]);

  // Initial load and auth state listener
  useEffect(() => {
    let isActive = true;

    if (!options.disableInitialLoad) {
      void readCurrentUser().then((nextUser) => {
        if (!isActive) return;
        setUser(nextUser);
        setIsLoading(false);
      });
    }

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        cachedUser = session?.user ?? null;
        setUser(cachedUser);
        setIsLoading(false);
      }
    );

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, [options.disableInitialLoad, readCurrentUser, supabase.auth]);

  const signInWithEmail = useCallback(
    async (email: string, redirectTo?: string): Promise<{ error: string | null }> => {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: buildAuthCallbackUrl(redirectTo),
        },
      });

      return { error: error?.message ?? null };
    },
    [supabase.auth]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    cachedUser = null;
    cachedUserPromise = null;
    setUser(null);
  }, [supabase.auth]);

  const refreshUser = useCallback(async () => {
    const nextUser = await supabase.auth.getUser().then(({ data: { user } }) => user);
    cachedUser = nextUser;
    cachedUserPromise = null;
    setUser(nextUser);
  }, [supabase.auth]);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    signInWithEmail,
    signOut,
    refreshUser,
  };
}
