"use client";

import { useState } from "react";
import { CalendarDays, Flag, Check, X } from "lucide-react";
import { formatMonthDay } from "@/lib/date";
import type { TransformationSummary } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TransformationProgressProps {
  summary: TransformationSummary;
  todayKey: string;
  onUpdateStartDate: (dateKey: string) => boolean;
}

export function TransformationProgress({
  summary,
  todayKey,
  onUpdateStartDate,
}: TransformationProgressProps) {
  const [editing, setEditing] = useState(false);
  const [draftDate, setDraftDate] = useState(summary.startDate);

  const handleSave = () => {
    if (draftDate && onUpdateStartDate(draftDate)) {
      setEditing(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent-soft text-accent">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  90-Day Transformation
                </h2>
                <span className="font-mono text-xs font-medium text-accent tabular-nums">
                  {summary.hasStarted
                    ? `Day ${summary.dayNumber} of ${summary.totalDays}`
                    : `Starts ${formatMonthDay(summary.startDate)}`}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {summary.isComplete
                  ? "90-day cycle complete. Adjust start date to begin a new block."
                  : `${summary.daysRemaining} days remaining · Started ${formatMonthDay(summary.startDate)}`}
              </p>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto sm:justify-end">
            {editing ? (
              <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
                <Input
                  type="date"
                  value={draftDate}
                  max={todayKey}
                  onChange={(e) => setDraftDate(e.target.value)}
                  aria-label="90-day start date"
                  className="h-8 flex-1 min-w-[130px] sm:w-36 sm:flex-none px-2 text-xs"
                />
                <Button
                  type="button"
                  size="icon"
                  className="h-8 w-8"
                  aria-label="Save start date"
                  onClick={handleSave}
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  aria-label="Cancel start date edit"
                  onClick={() => {
                    setDraftDate(summary.startDate);
                    setEditing(false);
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <>
                <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                  {summary.percent}%
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 text-xs"
                  onClick={() => {
                    setDraftDate(summary.startDate);
                    setEditing(true);
                  }}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Start date
                </Button>
              </>
            )}
          </div>
        </div>

        <div
          className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-surface border border-border"
          role="progressbar"
          aria-valuenow={summary.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="90-day transformation progress"
        >
          <div
            className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
            style={{ width: `${Math.max(summary.percent, summary.hasStarted ? 2 : 0)}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
