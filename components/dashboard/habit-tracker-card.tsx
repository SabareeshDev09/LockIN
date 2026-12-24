"use client";

import { useState, type FormEvent } from "react";
import { Check, Plus, Sparkles, Trash2 } from "lucide-react";
import { CATEGORY_META, CATEGORY_OPTIONS } from "@/lib/constants/dashboard";
import { formatMonthDay } from "@/lib/date";
import type { HabitItem, LifeCategory } from "@/types";
import { cn } from "@/lib/utils";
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

interface HabitTrackerCardProps {
  habits: HabitItem[];
  completedHabitIds: string[];
  selectedDate: string;
  onAddHabit: (title: string, category: LifeCategory) => boolean;
  onAddStarterHabits: () => void;
  onToggleHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function HabitTrackerCard({
  habits,
  completedHabitIds,
  selectedDate,
  onAddHabit,
  onAddStarterHabits,
  onToggleHabit,
  onDeleteHabit,
}: HabitTrackerCardProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<LifeCategory>("fitness");
  const [formError, setFormError] = useState<string | null>(null);

  const completedSet = new Set(completedHabitIds);
  const doneCount = habits.filter((h) => completedSet.has(h.id)).length;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Enter a habit name.");
      return;
    }
    onAddHabit(title, category);
    setTitle("");
    setFormError(null);
    setShowAdd(false);
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-4">
        <div className="min-w-0">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <span>Habit Tracker</span>
            {habits.length > 0 && (
              <Badge variant="accent" className="tabular-nums">
                {doneCount}/{habits.length}
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="mt-1">
            Daily anchors for {formatMonthDay(selectedDate)}.
          </CardDescription>
        </div>

        <Button
          type="button"
          size="sm"
          className="shrink-0"
          variant={showAdd ? "secondary" : "outline"}
          onClick={() => {
            setShowAdd((prev) => !prev);
            setFormError(null);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {showAdd && (
          <form
            onSubmit={handleSubmit}
            className="space-y-2.5 rounded-xl border border-border-strong bg-surface p-3"
          >
            <Input
              placeholder="e.g., Walk 30 minutes"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormError(null);
              }}
              maxLength={80}
              autoFocus
            />
            <div className="flex items-center gap-2">
              <select
                aria-label="Habit category"
                value={category}
                onChange={(e) => setCategory(e.target.value as LifeCategory)}
                className="h-9 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm">
                Save
              </Button>
            </div>
            {formError && (
              <p role="alert" className="text-xs text-destructive">
                {formError}
              </p>
            )}
          </form>
        )}

        {habits.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface/40 px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No habits configured yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted">
              Add your own daily habits or load 4 suggested starters (unchecked).
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={onAddStarterHabits}
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Add 4 starter habits
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {habits.map((habit) => {
              const checked = completedSet.has(habit.id);
              const cat = CATEGORY_META[habit.category];
              return (
                <li
                  key={habit.id}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                    checked
                      ? "border-accent/30 bg-accent-soft/55"
                      : "border-border bg-surface hover:border-border-strong"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onToggleHabit(habit.id)}
                    aria-pressed={checked}
                    aria-label={`${checked ? "Uncheck" : "Complete"} habit ${habit.title}`}
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all cursor-pointer",
                      checked
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border-strong bg-card hover:border-accent/50"
                    )}
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-sm font-medium",
                        checked ? "text-foreground" : "text-muted"
                      )}
                    >
                      {habit.title}
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-subtle">
                      <span className={cn("h-1.5 w-1.5 rounded-full", cat.dotClass)} />
                      {cat.shortLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    aria-label={`Delete habit ${habit.title}`}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-subtle transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
