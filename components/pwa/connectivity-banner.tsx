"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudUpload, RefreshCw, WifiOff } from "lucide-react";
import {
  flushPendingSyncQueue,
  getPendingSyncCount,
  getPendingSyncItems,
  SYNC_EVENT_NAME,
} from "@/lib/services/sync-queue";
import { Button } from "@/components/ui/button";

export function ConnectivityBanner() {
  const [online, setOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const refreshCounts = useCallback(() => {
    setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    const items = getPendingSyncItems();
    setPendingCount(items.length);
    const firstWithError = items.find((i) => i.lastError);
    setLastError(firstWithError?.lastError ?? null);
  }, []);

  const runFlush = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.onLine) return;
    if (getPendingSyncCount() === 0) return;
    setSyncing(true);
    try {
      await flushPendingSyncQueue();
    } finally {
      setSyncing(false);
      refreshCounts();
    }
  }, [refreshCounts]);

  useEffect(() => {
    refreshCounts();
    void runFlush();

    const onOnline = () => {
      refreshCounts();
      void runFlush();
    };
    const onOffline = () => refreshCounts();
    const onSyncChange = () => refreshCounts();

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener(SYNC_EVENT_NAME, onSyncChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener(SYNC_EVENT_NAME, onSyncChange);
    };
  }, [refreshCounts, runFlush]);

  if (online && pendingCount === 0) return null;

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-warning"
    >
      <div className="flex items-center gap-2">
        {!online ? (
          <WifiOff className="h-4 w-4 shrink-0" />
        ) : (
          <CloudUpload className="h-4 w-4 shrink-0" />
        )}
        <span>
          {!online
            ? "Offline mode — changes are safely queued on this device."
            : lastError
            ? `${pendingCount} pending ${pendingCount === 1 ? "change" : "changes"} (sync error: ${lastError})`
            : `${pendingCount} pending ${pendingCount === 1 ? "change" : "changes"} waiting to sync.`}
        </span>
      </div>

      {online && pendingCount > 0 && (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="h-7 px-2.5 text-[11px]"
          disabled={syncing}
          onClick={() => void runFlush()}
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Sync now"}
        </Button>
      )}
    </div>
  );
}
