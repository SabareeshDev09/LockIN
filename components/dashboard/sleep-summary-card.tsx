"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Moon, Plus, Star, Trash2 } from "lucide-react";
import {
  computeSleepHours,
  formatMonthDay,
  isEarlyBedtime,
} from "@/lib/date";
import type { LogSleepInput } from "@/hooks/use-dashboard";
import type { SleepEntry } from "@/types";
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

interface SleepSummaryCardProps {
  selectedDate: string;
  entry: SleepEntry | null;
  average7d: { avgHours: number | null; avgQuality: number | null; count: number };
  onLogSleep: (input: LogSleepInput) => { ok: boolean; error?: string };
  onDeleteSleep?: (dateKey: string) => void;
}

export function SleepSummaryCard({
  selectedDate,
  entry,
  average7d,
  onLogSleep,
  onDeleteSleep,
}: SleepSummaryCardProps) {
  const [showForm, setShowForm] = useState(false);
  const [bedtime, setBedtime] = useState(entry?.bedtime ?? "22:30");
  const [wakeTime, setWakeTime] = useState(entry?.wakeTime ?? "06:30");
  const [quality, setQuality] = useState(entry?.quality ?? 4);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setShowForm(false);
    setFormError(null);
  }, [selectedDate]);

  const previewDuration = computeSleepHours(bedtime, wakeTime);

  const handleOpen = () => {
    setBedtime(entry?.bedtime ?? "22:30");
    setWakeTime(entry?.wakeTime ?? "06:30");
    setQuality(entry?.quality ?? 4);
    setFormError(null);
    setShowForm((prev) => !prev);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = onLogSleep({
      date: selectedDate,
      bedtime,
      wakeTime,
      quality,
    });
    if (!res.ok) {
      setFormError(res.error ?? "Invalid sleep entry.");
      return;
    }
    setFormError(null);
    setShowForm(false);
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            <Moon className="h-4 w-4 shrink-0 text-accent" />
            Sleep Summary
          </CardTitle>
          <CardDescription className="mt-1">
            Recovery check for {formatMonthDay(selectedDate)}.
          </CardDescription>
        </div>

        <Button
          type="button"
          size="sm"
          className="shrink-0"
          variant={showForm ? "secondary" : "outline"}
          onClick={handleOpen}
        >
          <Plus className="h-3.5 w-3.5" />
          {entry ? "Edit" : "Log"}
        </Button>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-xl border border-border-strong bg-surface p-3.5"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="sleep-bed">Bedtime</Label>
                <Input
                  id="sleep-bed"
                  type="time"
                  value={bedtime}
                  onChange={(e) => {
                    setBedtime(e.target.value);
                    setFormError(null);
                  }}
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sleep-wake">Wake time</Label>
                <Input
                  id="sleep-wake"
                  type="time"
                  value={wakeTime}
                  onChange={(e) => {
                    setWakeTime(e.target.value);
                    setFormError(null);
                  }}
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted">Quality (1–5)</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setQuality(rating)}
                    aria-label={`Sleep quality ${rating} of 5`}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      quality >= rating
                        ? "border-accent/40 bg-accent-soft text-accent"
                        : "border-border bg-card text-muted-subtle"
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${quality >= rating ? "fill-current" : ""}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-muted-subtle">
              <span>
                Estimated:{" "}
                <strong className="text-foreground tabular-nums">
                  {previewDuration ? `${previewDuration} hrs` : "—"}
                </strong>
              </span>
              <Button type="submit" size="sm">
                Save sleep
              </Button>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-destructive">
                {formError}
              </p>
            )}
          </form>
        )}

        {entry ? (
          <div className="space-y-3">
            <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs text-muted">Duration</p>
                <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                  {entry.durationHours} <span className="text-xs font-normal text-muted-subtle">hrs</span>
                </p>
              </div>
              <div className="space-y-1 sm:text-right">
                <p className="font-mono text-xs text-muted tabular-nums">
                  {entry.bedtime} → {entry.wakeTime}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  {isEarlyBedtime(entry.bedtime) && (
                    <Badge variant="accent">Early bedtime</Badge>
                  )}
                  <Badge variant="subtle">{entry.quality}/5 quality</Badge>
                  {onDeleteSleep && (
                    <button
                      type="button"
                      onClick={() => onDeleteSleep(selectedDate)}
                      aria-label="Delete sleep log"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-subtle transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border-strong bg-surface/40 px-4 py-6 text-center">
            <p className="text-xs font-medium text-foreground">
              No sleep logged for this date
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Track your bedtime and wake time to build an early-sleep rhythm.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl border border-border/80 bg-surface/60 px-3.5 py-2.5 text-xs">
          <span className="text-muted">7-day average</span>
          <span className="font-medium text-foreground tabular-nums">
            {average7d.avgHours !== null
              ? `${average7d.avgHours} hrs · ${average7d.avgQuality}/5 (${average7d.count} ${average7d.count === 1 ? "log" : "logs"})`
              : "Awaiting logs"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
