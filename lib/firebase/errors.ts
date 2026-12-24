export function formatFirebaseError(error: unknown): string {
  if (!error || typeof error !== "object") {
    return "An unexpected error occurred. Please try again.";
  }

  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  const message =
    "message" in error && typeof error.message === "string" ? error.message : "";

  switch (code) {
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/missing-password":
      return "Enter your password.";
    case "auth/weak-password":
      return "Password must be at least 6 characters long (12+ recommended).";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes before trying again.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";
    case "auth/requires-recent-login":
      return "Please confirm your current password to complete this sensitive action.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not enabled in Firebase Authentication. Enable it under Security → Authentication → Sign-in method.";
    case "auth/configuration-not-found":
      return "Firebase Authentication is not initialized yet. Open Security → Authentication → click Get started → enable Email/Password.";
    case "auth/api-key-not-valid":
    case "auth/invalid-api-key":
      return "Invalid Firebase API key. Double-check NEXT_PUBLIC_FIREBASE_API_KEY in .env.local.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Authentication → Settings → Authorized domains.";
    case "auth/admin-restricted-operation":
      return "Sign-up is currently disabled in Firebase Authentication → Settings → User actions.";
    case "permission-denied":
      return "Access denied by Firestore security rules. Ensure you are signed in as the configured owner account.";
    case "unavailable":
      return "Cloud Firestore is temporarily unavailable. Changes are cached locally and will sync when online.";
    default:
      if (message.includes("Access denied")) {
        return message;
      }
      return code
        ? `Authentication or sync failed (${code}). Please verify your Firebase setup and try again.`
        : "Authentication or sync failed. Please verify your configuration and try again.";
  }
}
