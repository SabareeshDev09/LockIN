import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { DEFAULT_USER_PROFILE } from "@/lib/constants/default-profile";
import { getFirebaseAuth, isAuthorizedOwner } from "@/lib/firebase/auth";
import { getFirestoreDb } from "@/lib/firebase/firestore";
import { formatFirebaseError } from "@/lib/firebase/errors";
import { stripUndefinedDeep } from "@/lib/firebase/sanitize";
import {
  enqueueSync,
  hasPendingSync,
  isDeviceOnline,
  removeFromQueue,
} from "@/lib/services/sync-queue";
import type { ProfileResult, UserProfile } from "@/types";

const LOCAL_PROFILE_STORAGE_KEY = "lock-in:profile:v1";
const PROFILE_OP_KEY = "profile:onboarding";

function sanitizeProfile(input: Partial<UserProfile>): UserProfile {
  const age = Number.isFinite(input.age) && (input.age ?? 0) > 0 ? Math.round(input.age!) : DEFAULT_USER_PROFILE.age;
  const heightCm =
    Number.isFinite(input.heightCm) && (input.heightCm ?? 0) > 0
      ? Math.round(input.heightCm!)
      : DEFAULT_USER_PROFILE.heightCm;
  const currentWeightKg =
    Number.isFinite(input.currentWeightKg) && (input.currentWeightKg ?? 0) > 0
      ? Number(input.currentWeightKg!.toFixed(1))
      : DEFAULT_USER_PROFILE.currentWeightKg;

  return {
    name: input.name?.trim() || DEFAULT_USER_PROFILE.name,
    age,
    college: input.college?.trim() || DEFAULT_USER_PROFILE.college,
    degree: input.degree?.trim() || DEFAULT_USER_PROFILE.degree,
    currentYear: input.currentYear?.trim() || DEFAULT_USER_PROFILE.currentYear,
    currentSemester: input.currentSemester?.trim() || DEFAULT_USER_PROFILE.currentSemester,
    heightCm,
    currentWeightKg,
    fitnessGoal: input.fitnessGoal?.trim() || DEFAULT_USER_PROFILE.fitnessGoal,
    exercisePreference: input.exercisePreference?.trim() || DEFAULT_USER_PROFILE.exercisePreference,
    mainChallenge: input.mainChallenge?.trim() || DEFAULT_USER_PROFILE.mainChallenge,
    sleepPreference: input.sleepPreference?.trim() || DEFAULT_USER_PROFILE.sleepPreference,
    overallGoal: input.overallGoal?.trim() || DEFAULT_USER_PROFILE.overallGoal,
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : "",
    onboardingCompleted: Boolean(input.onboardingCompleted),
  };
}

function readLocalProfile(): ProfileResult {
  if (typeof window === "undefined") {
    return { profile: DEFAULT_USER_PROFILE, source: "local", isDefault: true };
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_STORAGE_KEY);
    if (!raw) {
      return { profile: DEFAULT_USER_PROFILE, source: "local", isDefault: true };
    }
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      profile: sanitizeProfile(parsed),
      source: "local",
      isDefault: false,
    };
  } catch {
    return { profile: DEFAULT_USER_PROFILE, source: "local", isDefault: true };
  }
}

function writeLocalProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Gracefully ignore storage quota errors so Firestore sync still proceeds
  }
}

export async function loadProfile(): Promise<ProfileResult> {
  if (hasPendingSync(PROFILE_OP_KEY)) {
    return readLocalProfile();
  }

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;

  if (db && isAuthorizedOwner(currentUser) && currentUser) {
    const ref = doc(db, "users", currentUser.uid, "profile", "onboarding");
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const sanitized = sanitizeProfile(snap.data() as Partial<UserProfile>);
      writeLocalProfile(sanitized);
      return {
        profile: sanitized,
        source: "firestore",
        isDefault: false,
      };
    }
    return {
      profile: DEFAULT_USER_PROFILE,
      source: "firestore",
      isDefault: true,
    };
  }

  return readLocalProfile();
}

export async function saveProfile(nextProfile: Omit<UserProfile, "updatedAt">): Promise<ProfileResult> {
  const sanitized = stripUndefinedDeep(
    sanitizeProfile({
      ...nextProfile,
      updatedAt: new Date().toISOString(),
      onboardingCompleted: true,
    })
  );

  writeLocalProfile(sanitized);

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;

  if (db && isAuthorizedOwner(currentUser) && currentUser) {
    if (!isDeviceOnline()) {
      enqueueSync({
        opKey: PROFILE_OP_KEY,
        kind: "profile",
        payload: sanitized as unknown as Record<string, unknown>,
      });
      return { profile: sanitized, source: "local", isDefault: false };
    }
    try {
      const ref = doc(db, "users", currentUser.uid, "profile", "onboarding");
      await setDoc(ref, sanitized);
      removeFromQueue(PROFILE_OP_KEY);
      return {
        profile: sanitized,
        source: "firestore",
        isDefault: false,
      };
    } catch (err) {
      const message = formatFirebaseError(err);
      enqueueSync({
        opKey: PROFILE_OP_KEY,
        kind: "profile",
        payload: sanitized as unknown as Record<string, unknown>,
        lastError: message,
      });
      throw new Error(`Queued offline (cloud sync failed): ${message}`);
    }
  }

  return {
    profile: sanitized,
    source: "local",
    isDefault: false,
  };
}

export async function resetProfileToDefaults(): Promise<ProfileResult> {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_PROFILE_STORAGE_KEY);
  }
  return {
    profile: DEFAULT_USER_PROFILE,
    source: "local",
    isDefault: true,
  };
}

export function subscribeProfile(
  onUpdate: (result: ProfileResult) => void,
  onError?: (err: unknown) => void
): () => void {
  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;

  if (!db || !currentUser || !isAuthorizedOwner(currentUser)) {
    return () => {};
  }

  const ref = doc(db, "users", currentUser.uid, "profile", "onboarding");
  return onSnapshot(
    ref,
    (snap) => {
      if (hasPendingSync(PROFILE_OP_KEY)) return;
      if (snap.exists()) {
        const sanitized = sanitizeProfile(snap.data() as Partial<UserProfile>);
        writeLocalProfile(sanitized);
        onUpdate({ profile: sanitized, source: "firestore", isDefault: false });
      }
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
