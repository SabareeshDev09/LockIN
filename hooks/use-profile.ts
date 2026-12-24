"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_USER_PROFILE } from "@/lib/constants/default-profile";
import {
  loadProfile,
  resetProfileToDefaults,
  saveProfile,
  subscribeProfile,
} from "@/lib/services/profile-service";
import { formatFirebaseError } from "@/lib/firebase/errors";
import type { StorageSource, UserProfile } from "@/types";

interface UseProfileReturn {
  profile: UserProfile;
  source: StorageSource;
  isDefault: boolean;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  updateProfile: (next: Omit<UserProfile, "updatedAt">) => Promise<boolean>;
  resetProfile: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useProfile(): UseProfileReturn {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [source, setSource] = useState<StorageSource>("local");
  const [isDefault, setIsDefault] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await loadProfile();
      setProfile(result.profile);
      setSource(result.source);
      setIsDefault(result.isDefault);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const unsubscribe = subscribeProfile(
      (result) => {
        setProfile(result.profile);
        setSource(result.source);
        setIsDefault(result.isDefault);
      },
      (err) => {
        setError(formatFirebaseError(err));
      }
    );
    return () => unsubscribe();
  }, [refresh]);

  const updateProfile = useCallback(
    async (next: Omit<UserProfile, "updatedAt">): Promise<boolean> => {
      setIsSaving(true);
      setError(null);
      try {
        const result = await saveProfile(next);
        setProfile(result.profile);
        setSource(result.source);
        setIsDefault(result.isDefault);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save profile.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const resetProfile = useCallback(async () => {
    setIsSaving(true);
    setError(null);
    try {
      const result = await resetProfileToDefaults();
      setProfile(result.profile);
      setSource(result.source);
      setIsDefault(result.isDefault);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset profile.");
    } finally {
      setIsSaving(false);
    }
  }, []);

  return {
    profile,
    source,
    isDefault,
    isLoading,
    isSaving,
    error,
    updateProfile,
    resetProfile,
    refresh,
  };
}
