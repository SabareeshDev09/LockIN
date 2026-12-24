"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  Smartphone,
  Trash2,
} from "lucide-react";
import { getFirebaseStatus } from "@/lib/firebase/config";
import { formatFirebaseError } from "@/lib/firebase/errors";
import {
  buildExportBundle,
  clearAllLocalLockInData,
  triggerJsonDownload,
} from "@/lib/services/data-portability";
import { deleteOwnerAccountAndData } from "@/lib/services/account-service";
import { useAuth } from "@/components/auth/auth-provider";
import { RemindersPanel } from "@/components/pwa/reminders-panel";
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

const COLOR_TOKENS = [
  { name: "Background", value: "#090B0A", swatch: "bg-[#090B0A]" },
  { name: "Surface", value: "#111513", swatch: "bg-[#111513]" },
  { name: "Card", value: "#151A17", swatch: "bg-[#151A17]" },
  { name: "Border", value: "#232A26", swatch: "bg-[#232A26]" },
  { name: "Accent", value: "#A3FF65", swatch: "bg-[#A3FF65]" },
];

export function SettingsView() {
  const status = getFirebaseStatus();
  const { user, ownerUidPinned, signOut, sendPasswordReset } = useAuth();

  const [copiedUid, setCopiedUid] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  // Account deletion state
  const [confirmWord, setConfirmWord] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setActionError(null);
    setExportNotice(null);
    try {
      const bundle = await buildExportBundle();
      const filename = triggerJsonDownload(bundle);
      setExportNotice(`Exported personal backup to ${filename} (${bundle.source} source).`);
    } catch (err) {
      setActionError(formatFirebaseError(err));
    } finally {
      setExporting(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setActionError(null);
    setResetNotice(null);
    const ok = await sendPasswordReset(user.email);
    if (ok) {
      setResetNotice(`Password reset link sent to ${user.email}.`);
    }
  };

  const handleClearLocal = () => {
    clearAllLocalLockInData();
    setExportNotice("All local browser data cleared. Reload to start fresh.");
  };

  const handleDeleteAccount = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActionError(null);
    if (confirmWord.trim() !== "DELETE") {
      setActionError('Type "DELETE" to confirm permanent account removal.');
      return;
    }
    if (!deletePassword) {
      setActionError("Enter your current password to re-authenticate.");
      return;
    }

    setDeleting(true);
    try {
      await deleteOwnerAccountAndData(deletePassword);
      setDeletePassword("");
      setConfirmWord("");
    } catch (err) {
      setActionError(formatFirebaseError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent">
            <Lock className="h-3 w-3" />
            Private Architecture
          </Badge>
          <Badge variant="subtle">No public profiles</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Settings, Auth & Privacy
        </h1>
        <p className="text-sm text-muted">
          Manage your private owner session, Firebase connectivity, data exports, account deletion, and PWA readiness.
        </p>
      </section>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {exportNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-xs text-accent"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      {resetNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-xs text-accent"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{resetNotice}</span>
        </div>
      )}

      {/* Owner Account & Session */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-4 w-4 text-accent" />
              <CardTitle>Owner Account & Session</CardTitle>
            </div>
            <Badge variant={user ? "accent" : "subtle"}>
              {user ? "Authenticated" : "Local preview"}
            </Badge>
          </div>
          <CardDescription>
            Every Firestore document is strictly scoped under your authenticated UID.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {user ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface p-3.5">
                  <p className="text-[11px] text-muted-subtle">Email</p>
                  <p className="mt-1 truncate text-sm font-medium text-foreground">
                    {user.email}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-subtle">Firebase UID</p>
                    <p className="mt-1 truncate font-mono text-xs text-foreground">
                      {user.uid}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={handleCopyUid}
                    aria-label="Copy Firebase UID"
                  >
                    {copiedUid ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              {!ownerUidPinned && (
                <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Bootstrap warning: pin your UID above into{" "}
                    <code className="font-mono">NEXT_PUBLIC_OWNER_UID</code> in{" "}
                    <code className="font-mono">.env.local</code> and{" "}
                    <code className="font-mono">firestore.rules</code> to lock registration
                    and enforce strict single-owner access.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={handlePasswordReset}>
                  Send Password Reset Email
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => void signOut()}>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-xs text-muted">
              <span>
                {status.configured
                  ? "Sign in with your private owner account to enable cloud sync."
                  : "Add Firebase keys in .env.local to activate authentication and real-time Firestore sync."}
              </span>
              <Button asChild size="sm" variant="secondary">
                <Link href="/login">Open Auth Screen</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Firebase Status */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Database className="h-4 w-4 text-accent" />
                <CardTitle>Firebase & Firestore</CardTitle>
              </div>
              <Badge variant={status.configured ? "accent" : "warning"}>
                {status.configured ? "Configured" : "Not configured"}
              </Badge>
            </div>
            <CardDescription>
              Credentials are read exclusively from environment variables — zero secrets in source.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {status.configured ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-accent/25 bg-accent-soft p-3.5 text-xs text-accent">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  All required Firebase environment keys are present.
                  {status.ownerUidConfigured
                    ? " Single-owner UID lock is active."
                    : " Add NEXT_PUBLIC_OWNER_UID to disable new registrations."}
                </span>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-warning/25 bg-warning/10 p-3.5 text-xs text-warning">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Running in safe local mode until you copy{" "}
                    <code className="font-mono">.env.example</code> to{" "}
                    <code className="font-mono">.env.local</code> and add your Firebase keys.
                  </span>
                </div>
                <ul className="space-y-1 pl-6 font-mono text-[11px] text-muted list-disc">
                  {status.missingKeys.map((key) => (
                    <li key={key}>{key}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs leading-relaxed text-muted-subtle">
              Restrictive rules templates live in{" "}
              <code className="font-mono text-muted">firestore.rules</code> and{" "}
              <code className="font-mono text-muted">storage.rules</code>.
            </p>
          </CardContent>
        </Card>

        {/* PWA Status */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-4 w-4 text-accent" />
                <CardTitle>Progressive Web App</CardTitle>
              </div>
              <Badge variant="accent">Installable</Badge>
            </div>
            <CardDescription>
              Configured with manifest, app icons, standalone display, and production service worker.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-muted">
            <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
              <p className="font-medium text-foreground">How to install</p>
              <p>Desktop Chrome/Edge: click the install icon in the address bar over HTTPS or localhost.</p>
              <p>iOS Safari: Share → Add to Home Screen. Android Chrome: Menu → Add to Home screen.</p>
            </div>
            <p className="text-muted-subtle">
              Service worker caches app shell routes only — never caches authentication or Firestore API calls.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Notifications & Daily IST Reminders */}
      <RemindersPanel />

      {/* Data Export & Privacy Portability */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Download className="h-4 w-4 text-accent" />
            <CardTitle>Personal Data Export</CardTitle>
          </div>
          <CardDescription>
            Download a complete JSON backup of your profile, dashboard, and all 6 modules directly in your browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2.5">
          <Button type="button" size="sm" onClick={handleExport} disabled={exporting}>
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Preparing export..." : "Export All Data (JSON)"}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={handleClearLocal}>
            Clear Local Browser Cache
          </Button>
        </CardContent>
      </Card>

      {/* Secure Account Deletion */}
      <Card className="border-destructive/30">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Trash2 className="h-4 w-4 text-destructive" />
            <CardTitle className="text-destructive">Danger Zone — Delete Account</CardTitle>
          </div>
          <CardDescription>
            Permanently deletes all owner Firestore documents, removes the Firebase Auth user, and wipes local browser storage. Export a backup first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {user ? (
            <form onSubmit={handleDeleteAccount} className="space-y-3 max-w-md">
              <div className="space-y-1.5">
                <Label htmlFor="del-confirm">Type DELETE to confirm</Label>
                <Input
                  id="del-confirm"
                  value={confirmWord}
                  onChange={(e) => setConfirmWord(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="del-password">Current Password (re-authentication)</Label>
                <Input
                  id="del-password"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
              <Button type="submit" variant="destructive" size="sm" disabled={deleting}>
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Deleting permanently..." : "Permanently Delete Account & Data"}
              </Button>
            </form>
          ) : (
            <p className="text-xs text-muted">
              Sign in with your Firebase owner account to manage account deletion. For local-only data, use{" "}
              <strong className="text-foreground">Clear Local Browser Cache</strong> above.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Design Tokens */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Palette className="h-4 w-4 text-accent" />
            <CardTitle>Design System Tokens</CardTitle>
          </div>
          <CardDescription>Core dark palette powering LOCK IN across every screen.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {COLOR_TOKENS.map((token) => (
              <div key={token.name} className="rounded-xl border border-border bg-surface p-3">
                <div className={`h-12 w-full rounded-lg border border-white/10 ${token.swatch}`} />
                <p className="mt-2.5 text-xs font-medium text-foreground">{token.name}</p>
                <p className="font-mono text-[11px] text-muted-subtle">{token.value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
