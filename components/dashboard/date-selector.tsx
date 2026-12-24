"use client";

import { Calendar, ChevronLeft, ChevronRight, History } from "lucide-react";
import {
  formatMonthDay,
  formatWeekdayShort,
  getLastNDays,
  shiftDateKey,
} from "@/lib/date";
import { hasActivityOnDate } from "@/lib/services/dashboard-service";
import type { DashboardState } from "@/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface DateSelectorProps {
  selectedDate: string;
  todayKey: string;
  state: DashboardState;
  onSelectDate: (dateKey: string) => void;
}

export function DateSelector({
  selectedDate,
  todayKey,
  state,
  onSelectDate,
}: DateSelectorProps) {
  const isToday = selectedDate === todayKey;
  const recentDays = getLastNDays(todayKey, 7);

  return (
    <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            aria-label="Previous day"
            onClick={() => onSelectDate(shiftDateKey(selectedDate, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <label className="relative inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 h-8 text-xs font-medium text-foreground transition-colors hover:border-border-strong cursor-pointer">
            <Calendar className="h-3.5 w-3.5 text-accent shrink-0" />
            <span>{isToday ? `Today · ${formatMonthDay(selectedDate)}` : formatMonthDay(selectedDate)}</span>
            <input
              type="date"
              aria-label="Select dashboard date"
              value={selectedDate}
              max={todayKey}
              onChange={(e) => {
                if (e.target.value) onSelectDate(e.target.value);
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            aria-label="Next day"
            disabled={isToday}
            onClick={() => onSelectDate(shiftDateKey(selectedDate, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {!isToday && (
            <>
              <Badge variant="warning">
                <History className="h-3 w-3" />
                Viewing History
              </Badge>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-7 px-2.5 text-[11px]"
                onClick={() => onSelectDate(todayKey)}
              >
                Back to Today
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 7-day quick history strip */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" role="group" aria-label="Last 7 days">
        {recentDays.map((dayKey) => {
          const active = dayKey === selectedDate;
          const isCurrentToday = dayKey === todayKey;
          const hasActivity = hasActivityOnDate(state, dayKey);
          const dayNum = Number(dayKey.slice(8, 10));

          return (
            <button
              key={dayKey}
              type="button"
              onClick={() => onSelectDate(dayKey)}
              aria-pressed={active}
              aria-label={`View ${dayKey}${hasActivity ? " (activity logged)" : ""}`}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center rounded-xl border py-1.5 sm:py-2 px-0.5 sm:px-1 transition-all cursor-pointer",
                active
                  ? "border-accent/50 bg-accent-soft text-foreground"
                  : "border-transparent bg-surface/70 text-muted hover:border-border hover:text-foreground"
              )}
            >
              <span className="text-[9px] sm:text-[10px] font-medium uppercase tracking-wide text-muted-subtle">
                {formatWeekdayShort(dayKey).slice(0, 3)}
              </span>
              <span
                className={cn(
                  "mt-0.5 text-xs sm:text-sm font-semibold tabular-nums",
                  active ? "text-accent" : isCurrentToday ? "text-foreground" : "text-muted"
                )}
              >
                {dayNum}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "mt-1 h-1.5 w-1.5 rounded-full transition-colors",
                  hasActivity
                    ? "bg-accent"
                    : active
                    ? "bg-accent/30"
                    : "bg-border-strong"
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
