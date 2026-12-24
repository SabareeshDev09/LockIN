"use client";

import { cn } from "@/lib/utils";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface TabsBarProps<T extends string> {
  tabs: ReadonlyArray<TabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function TabsBar<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
}: TabsBarProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer",
              active
                ? "border-accent/40 bg-accent-soft text-accent"
                : "border-border bg-card text-muted hover:border-border-strong hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                  active
                    ? "bg-accent/20 text-accent"
                    : "bg-surface text-muted-subtle"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
