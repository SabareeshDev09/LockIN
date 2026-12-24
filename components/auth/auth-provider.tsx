"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "firebase/auth";
import { getFirebaseStatus, getOwnerUid } from "@/lib/firebase/config";
import {
  isAuthorizedOwner,
  registerOwner,
  requestPasswordReset,
  signInOwner,
  signOutOwner,
  subscribeToAuthState,
} from "@/lib/firebase/auth";
import { formatFirebaseError } from "@/lib/firebase/errors";

interface AuthContextValue {
  user: User | null;
  isConfigured: boolean;
  ownerUidPinned: boolean;
  isAuthorized: boolean;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const status = useMemo(() => getFirebaseStatus(), []);
  const ownerUidPinned = useMemo(() => Boolean(getOwnerUid()), []);

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(status.configured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!status.configured) {
      setIsLoading(false);
      return;
    }

    const unsubscribe = subscribeToAuthState((nextUser) => {
      if (nextUser && !isAuthorizedOwner(nextUser)) {
        setError(
          "Access denied. This private LOCK IN instance only permits the configured owner account."
        );
        void signOutOwner();
        setUser(null);
        setIsLoading(false);
        return;
      }
      setUser(nextUser);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [status.configured]);

  const signIn = useCallback(async (email: string, password: string): Promise<boolean> => {
    setError(null);
    try {
      const signedIn = await signInOwner(email, password);
      setUser(signedIn);
      return true;
    } catch (err) {
      setError(formatFirebaseError(err));
      return false;
    }
  }, []);

  const register = useCallback(async (email: string, password: string): Promise<boolean> => {
    setError(null);
    try {
      const created = await registerOwner(email, password);
      setUser(created);
      return true;
    } catch (err) {
      setError(formatFirebaseError(err));
      return false;
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setError(null);
    try {
      await requestPasswordReset(email);
      return true;
    } catch (err) {
      setError(formatFirebaseError(err));
      return false;
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      await signOutOwner();
      setUser(null);
    } catch (err) {
      setError(formatFirebaseError(err));
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isConfigured: status.configured,
      ownerUidPinned,
      isAuthorized: isAuthorizedOwner(user),
      isLoading,
      error,
      clearError,
      signIn,
      register,
      sendPasswordReset,
      signOut,
    }),
    [
      user,
      status.configured,
      ownerUidPinned,
      isLoading,
      error,
      clearError,
      signIn,
      register,
      sendPasswordReset,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
