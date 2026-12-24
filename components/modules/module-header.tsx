import type { ReactNode } from "react";
import { Lock, AlertCircle } from "lucide-react";
import type { StorageSource } from "@/types";
import { Badge } from "@/components/ui/badge";
import { ModuleIcon } from "@/components/module-icon";

interface ModuleHeaderProps {
  icon: string;
  badgeText: string;
  title: string;
  description: string;
  source: StorageSource;
  error?: string | null;
  action?: ReactNode;
}

export function ModuleHeader({
  icon,
  badgeText,
  title,
  description,
  source,
  error,
  action,
}: ModuleHeaderProps) {
  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border-strong bg-card text-accent">
            <ModuleIcon name={icon} className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">
                <Lock className="h-3 w-3" />
                {badgeText}
              </Badge>
              <Badge variant="subtle">
                {source === "firestore" ? "Cloud synced" : "Local device storage"}
              </Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            <p className="max-w-2xl text-sm text-muted">{description}</p>
          </div>
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
