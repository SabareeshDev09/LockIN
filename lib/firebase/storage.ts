import {
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from "firebase/storage";
import { getFirebaseApp } from "./config";

let cachedStorage: FirebaseStorage | null = null;

export function getFirebaseStorageInstance(): FirebaseStorage | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedStorage) {
    cachedStorage = getStorage(app);
  }
  return cachedStorage;
}

export interface UploadedPhotoResult {
  storagePath: string;
  downloadUrl: string;
}

/**
 * Uploads a compressed private progress photo to `users/{uid}/photos/{photoId}.jpg`.
 * Access is restricted server-side by `storage.rules` (owner UID only, image MIME, <10 MB).
 */
export async function uploadPrivatePhoto(
  uid: string,
  photoId: string,
  blob: Blob
): Promise<UploadedPhotoResult> {
  const storage = getFirebaseStorageInstance();
  if (!storage) {
    throw new Error("Firebase Storage is not configured.");
  }

  const storagePath = `users/${uid}/photos/${photoId}.jpg`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, blob, {
    contentType: "image/jpeg",
    cacheControl: "private, max-age=3600",
  });
  const downloadUrl = await getDownloadURL(storageRef);
  return { storagePath, downloadUrl };
}

export async function deletePrivatePhoto(storagePath: string): Promise<void> {
  const storage = getFirebaseStorageInstance();
  if (!storage || !storagePath) return;
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef);
}
