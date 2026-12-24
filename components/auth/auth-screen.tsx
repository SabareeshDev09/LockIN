"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "login" | "register" | "reset";

export function AuthScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    isConfigured,
    ownerUidPinned,
    error,
    clearError,
    signIn,
    register,
    sendPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setNotice(null);
    clearError();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    clearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setLocalError("Enter a valid email address.");
      return;
    }

    if (mode === "reset") {
      setSubmitting(true);
      const ok = await sendPasswordReset(trimmedEmail);
      setSubmitting(false);
      if (ok) {
        setNotice("If an account exists for this email, a password reset link has been sent.");
      }
      return;
    }

    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters long.");
      return;
    }

    if (mode === "register") {
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      const ok = await register(trimmedEmail, password);
      setSubmitting(false);
      if (ok) {
        if (pathname === "/login") {
          router.replace("/settings");
        } else {
          setNotice("Owner account created. Pin your UID in .env.local and deploy firestore.rules.");
        }
      }
      return;
    }

    setSubmitting(true);
    const ok = await signIn(trimmedEmail, password);
    setSubmitting(false);
    if (ok && pathname === "/login") {
      router.replace("/");
    }
  };

  const displayError = localError ?? error;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark />
          <Badge variant="accent">
            <Lock className="h-3 w-3" />
            Private Single-User OS
          </Badge>
        </div>

        <Card className="border-border-strong">
          <CardHeader>
            <CardTitle>
              {mode === "login" && "Sign in to LOCK IN"}
              {mode === "register" && "Create Owner Account"}
              {mode === "reset" && "Reset Password"}
            </CardTitle>
            <CardDescription>
              {mode === "login" &&
                "Protected workspace exclusively for the authenticated owner account."}
              {mode === "register" &&
                "Available only before NEXT_PUBLIC_OWNER_UID is locked in your environment."}
              {mode === "reset" &&
                "Enter your owner email to receive a password reset link from Firebase."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {!isConfigured ? (
              <div className="space-y-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-xs leading-relaxed text-warning">
                <p className="font-semibold">Firebase is not configured yet</p>
                <p className="text-muted">
                  Copy <code className="font-mono text-foreground">.env.example</code> to{" "}
                  <code className="font-mono text-foreground">.env.local</code>, add your
                  Firebase project config, and restart the server to enable protected login
                  and cloud sync.
                </p>
                <Button asChild size="sm" variant="secondary" className="w-full">
                  <Link href="/">Continue in Local Preview Mode</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="auth-email">Email</Label>
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                {mode !== "reset" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-password">Password</Label>
                    <Input
                      id="auth-password"
                      type="password"
                      autoComplete={
                        mode === "register" ? "new-password" : "current-password"
                      }
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                )}

                {mode === "register" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="auth-confirm">Confirm Password</Label>
                    <Input
                      id="auth-confirm"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                )}

                {displayError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{displayError}</span>
                  </div>
                )}

                {notice && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs text-accent"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{notice}</span>
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting
                    ? "Please wait..."
                    : mode === "login"
                    ? "Sign In"
                    : mode === "register"
                    ? "Register Owner Account"
                    : "Send Reset Email"}
                </Button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-muted">
                  {mode !== "login" ? (
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="hover:text-foreground underline underline-offset-4 cursor-pointer"
                    >
                      Back to Sign In
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="hover:text-foreground underline underline-offset-4 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}

                  {mode !== "register" && !ownerUidPinned && (
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className="text-accent hover:underline underline-offset-4 cursor-pointer"
                    >
                      Initial owner setup
                    </button>
                  )}
                </div>

                {ownerUidPinned && (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-[11px] text-muted-subtle">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span>Public registration is disabled. Owner UID lock is active.</span>
                  </div>
                )}
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
