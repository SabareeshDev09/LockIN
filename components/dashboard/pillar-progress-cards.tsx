"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Code2,
  GraduationCap,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import type { AddProgressInput } from "@/hooks/use-dashboard";
import type { ProgressItem, ProgressPillar } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface SinglePillarCardProps {
  pillar: ProgressPillar;
  items: ProgressItem[];
  onAdd: (input: AddProgressInput) => { ok: boolean; error?: string };
  onAdjust: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
}

function SinglePillarCard({
  pillar,
  items,
  onAdd,
  onAdjust,
  onDelete,
}: SinglePillarCardProps) {
  const isAcademic = pillar === "academics";
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [current, setCurrent] = useState("0");
  const [target, setTarget] = useState("10");
  const [unit, setUnit] = useState(isAcademic ? "modules" : "problems");
  const [formError, setFormError] = useState<string | null>(null);

  const avgPercent =
    items.length > 0
      ? Math.round(
          items.reduce((sum, item) => sum + Math.min(1, item.current / item.target), 0) /
            items.length *
            100
        )
      : null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = onAdd({
      pillar,
      title,
      current: Number(current) || 0,
      target: Number(target) || 0,
      unit,
    });
    if (!res.ok) {
      setFormError(res.error ?? "Invalid goal.");
      return;
    }
    setTitle("");
    setCurrent("0");
    setTarget("10");
    setFormError(null);
    setShowForm(false);
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            {isAcademic ? (
              <GraduationCap className="h-4 w-4 shrink-0 text-accent" />
            ) : (
              <Code2 className="h-4 w-4 shrink-0 text-accent" />
            )}
            <span>{isAcademic ? "Academics Progress" : "Career & Skills"}</span>
          </CardTitle>
          <CardDescription className="mt-1 tabular-nums">
            {avgPercent !== null
              ? `${avgPercent}% avg across ${items.length} tracked ${items.length === 1 ? "goal" : "goals"}`
              : isAcademic
              ? "SRM Sem 4 · Add subjects, units, or lab goals."
              : "AI/ML, DSA & builds · Add skill milestones."}
          </CardDescription>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant={showForm ? "secondary" : "outline"}
            size="sm"
            className="h-8 px-2.5 text-xs"
            onClick={() => {
              setShowForm((prev) => !prev);
              setFormError(null);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
          <Link
            href={isAcademic ? "/academics" : "/career"}
            aria-label={`Open ${isAcademic ? "Academics" : "Career"} module`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-subtle transition-colors hover:border-border-strong hover:text-foreground"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="space-y-2.5 rounded-xl border border-border-strong bg-surface p-3"
          >
            <Input
              placeholder={
                isAcademic
                  ? "e.g., Operating Systems Syllabus"
                  : "e.g., DSA Array & HashMap Problems"
              }
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormError(null);
              }}
              className="h-9 text-xs"
              required
            />
            <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
              <Input
                type="number"
                min={0}
                placeholder="Done"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                aria-label="Current progress"
                className="h-9 text-xs"
              />
              <Input
                type="number"
                min={1}
                placeholder="Target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                aria-label="Target progress"
                className="h-9 text-xs"
              />
              <Input
                placeholder="Unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                aria-label="Progress unit"
                className="h-9 text-xs"
              />
            </div>
            {formError && (
              <p role="alert" className="text-xs text-destructive">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save goal
              </Button>
            </div>
          </form>
        )}

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-surface/40 px-4 py-7 text-center">
            <p className="text-xs font-medium text-foreground">
              No {isAcademic ? "academic" : "career"} trackers added yet
            </p>
            <p className="mt-1 text-[11px] text-muted">
              {isAcademic
                ? "Track real syllabus units, assignments, or exam prep topics."
                : "Track DSA reps, ML modules, or portfolio project milestones."}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const pct = Math.min(100, Math.round((item.current / item.target) * 100));
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-border bg-surface p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-muted-subtle tabular-nums">
                        {item.current} / {item.target} {item.unit} · {pct}%
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAdjust(item.id, -1)}
                        disabled={item.current <= 0}
                        aria-label={`Decrement ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted transition-colors hover:text-foreground disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjust(item.id, 1)}
                        disabled={item.current >= item.target}
                        aria-label={`Increment ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-accent/30 bg-accent-soft text-accent transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-subtle transition-colors hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-card-elevated">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

interface PillarProgressCardsProps {
  items: ProgressItem[];
  onAdd: (input: AddProgressInput) => { ok: boolean; error?: string };
  onAdjust: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
}

export function PillarProgressCards({
  items,
  onAdd,
  onAdjust,
  onDelete,
}: PillarProgressCardsProps) {
  const academicItems = items.filter((item) => item.pillar === "academics");
  const careerItems = items.filter((item) => item.pillar === "career");

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SinglePillarCard
        pillar="academics"
        items={academicItems}
        onAdd={onAdd}
        onAdjust={onAdjust}
        onDelete={onDelete}
      />
      <SinglePillarCard
        pillar="career"
        items={careerItems}
        onAdd={onAdd}
        onAdjust={onAdjust}
        onDelete={onDelete}
      />
    </div>
  );
}
