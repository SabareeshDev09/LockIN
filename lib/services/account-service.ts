import { deleteDoc, doc } from "firebase/firestore";
import {
  deleteAuthenticatedUser,
  reauthenticateCurrentUser,
} from "@/lib/firebase/auth";
import { getFirestoreDb, OWNER_MODULE_KEYS } from "@/lib/firebase/firestore";
import { clearAllLocalLockInData } from "@/lib/services/data-portability";

/**
 * Secure single-owner account deletion flow:
 * 1. Re-authenticate with current password (protects against stale sessions).
 * 2. Delete all owner-scoped Firestore documents (profile, dashboard, all 6 modules).
 * 3. Delete the Firebase Authentication user record.
 * 4. Clear all local browser storage entries prefixed with `lock-in:`.
 */
export async function deleteOwnerAccountAndData(currentPassword: string): Promise<void> {
  const user = await reauthenticateCurrentUser(currentPassword);
  const db = getFirestoreDb();

  if (db) {
    const deletions = [
      deleteDoc(doc(db, "users", user.uid, "profile", "onboarding")),
      deleteDoc(doc(db, "users", user.uid, "dashboard", "state")),
      ...OWNER_MODULE_KEYS.map((key) =>
        deleteDoc(doc(db, "users", user.uid, "modules", key))
      ),
    ];
    await Promise.all(deletions);
  }

  await deleteAuthenticatedUser(user);
  clearAllLocalLockInData();
}
