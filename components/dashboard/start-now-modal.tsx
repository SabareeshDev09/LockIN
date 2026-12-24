"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  MICRO_STEP_SUGGESTIONS,
} from "@/lib/constants/dashboard";
import { formatTimer } from "@/lib/date";
import type { AddTaskInput } from "@/hooks/use-dashboard";
import type { LifeCategory, TaskItem } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

const FIVE_MINUTES = 5 * 60;

interface StartNowModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tasks: TaskItem[];
  selectedDate: string;
  initialTaskId?: string | null;
  onAddTask: (input: AddTaskInput) => TaskItem | null;
  onRecordOutcome: (params: {
    taskId: string;
    taskTitle: string;
    microStep: string;
    durationSeconds: number;
    outcome: "started" | "completed";
  }) => void;
}

type ModalStep = "setup" | "timer" | "done";

export function StartNowModal({
  open,
  onOpenChange,
  tasks,
  selectedDate,
  initialTaskId,
  onAddTask,
  onRecordOutcome,
}: StartNowModalProps) {
  const incompleteTasks = useMemo(
    () => tasks.filter((t) => t.status !== "completed"),
    [tasks]
  );

  const [step, setStep] = useState<ModalStep>("setup");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [creatingNew, setCreatingNew] = useState<boolean>(false);
  const [newTaskTitle, setNewTaskTitle] = useState<string>("");
  const [newTaskCategory, setNewTaskCategory] = useState<LifeCategory>("discipline");
  const [microStep, setMicroStep] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);

  const [secondsLeft, setSecondsLeft] = useState<number>(FIVE_MINUTES);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeTask, setActiveTask] = useState<{ id: string; title: string } | null>(null);
  const [lastOutcome, setLastOutcome] = useState<"started" | "completed" | null>(null);

  const wasOpenRef = useRef<boolean>(false);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      setIsRunning(false);
      return;
    }

    // Only initialize modal state on false -> true open transition so creating
    // a new task mid-flow never resets the active 5-minute countdown timer.
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    setStep("setup");
    setFormError(null);
    setSecondsLeft(FIVE_MINUTES);
    setIsRunning(false);
    setLastOutcome(null);
    setActiveTask(null);

    if (initialTaskId && incompleteTasks.some((t) => t.id === initialTaskId)) {
      const found = incompleteTasks.find((t) => t.id === initialTaskId);
      setCreatingNew(false);
      setSelectedTaskId(initialTaskId);
      setMicroStep(found?.microStep ?? "");
    } else if (incompleteTasks.length > 0) {
      const first = incompleteTasks[0]!;
      setCreatingNew(false);
      setSelectedTaskId(first.id);
      setMicroStep(first.microStep ?? "");
    } else {
      setCreatingNew(true);
      setSelectedTaskId("");
      setMicroStep("");
    }
  }, [open, initialTaskId, incompleteTasks]);

  useEffect(() => {
    if (!isRunning || step !== "timer") return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, step]);

  const handleSelectExisting = (taskId: string) => {
    setSelectedTaskId(taskId);
    setCreatingNew(false);
    setFormError(null);
    const found = incompleteTasks.find((t) => t.id === taskId);
    setMicroStep(found?.microStep ?? "");
  };

  const handleLaunchTimer = () => {
    setFormError(null);
    const cleanStep = microStep.trim();
    if (!cleanStep) {
      setFormError("Define a tiny 5-minute starting action before launching the timer.");
      return;
    }

    let taskId = selectedTaskId;
    let taskTitle = incompleteTasks.find((t) => t.id === selectedTaskId)?.title ?? "";

    if (creatingNew || !taskId) {
      const cleanTitle = newTaskTitle.trim();
      if (!cleanTitle) {
        setFormError("Pick an existing task or enter the task you're putting off.");
        return;
      }
      const created = onAddTask({
        title: cleanTitle,
        category: newTaskCategory,
        priority: "high",
        dueDate: selectedDate,
        microStep: cleanStep,
      });
      if (!created) {
        setFormError("Could not create the task. Please try again.");
        return;
      }
      taskId = created.id;
      taskTitle = created.title;
      setNewTaskTitle("");
    }

    setActiveTask({ id: taskId, title: taskTitle });
    setSecondsLeft(FIVE_MINUTES);
    setStep("timer");
    setIsRunning(true);
  };

  const handleOutcome = (outcome: "started" | "completed") => {
    if (!activeTask) return;
    setIsRunning(false);
    const elapsed = Math.max(0, FIVE_MINUTES - secondsLeft);
    onRecordOutcome({
      taskId: activeTask.id,
      taskTitle: activeTask.title,
      microStep: microStep.trim(),
      durationSeconds: elapsed,
      outcome,
    });
    setLastOutcome(outcome);
    setStep("done");
  };

  // SVG countdown ring geometry
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const progress = (FIVE_MINUTES - secondsLeft) / FIVE_MINUTES;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="accent">
              <Zap className="h-3 w-3" />
              START NOW
            </Badge>
            <Badge variant="subtle">5-Minute Rule</Badge>
          </div>
          <DialogTitle>
            {step === "setup" && "Break the resistance."}
            {step === "timer" && (secondsLeft === 0 ? "5 minutes complete." : "Just five minutes.")}
            {step === "done" && (lastOutcome === "completed" ? "Task completed." : "Momentum started.")}
          </DialogTitle>
          <DialogDescription>
            {step === "setup" &&
              "Pick the task you're procrastinating on and shrink it into a frictionless 5-minute first move."}
            {step === "timer" &&
              "Focus only on the tiny starting step below. You can stop after five minutes or keep going."}
            {step === "done" &&
              "Logged to your real activity history and XP total."}
          </DialogDescription>
        </DialogHeader>

        {step === "setup" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Task you&apos;re avoiding</Label>
                {incompleteTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingNew((prev) => !prev);
                      setFormError(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    {creatingNew ? "Choose existing" : "New task"}
                  </button>
                )}
              </div>

              {creatingNew || incompleteTasks.length === 0 ? (
                <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
                  <Input
                    placeholder="e.g., Revise Neural Networks Unit 3"
                    value={newTaskTitle}
                    onChange={(e) => {
                      setNewTaskTitle(e.target.value);
                      setFormError(null);
                    }}
                    maxLength={120}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORY_OPTIONS.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewTaskCategory(cat)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          newTaskCategory === cat
                            ? "border-accent/40 bg-accent-soft text-accent"
                            : "border-border bg-card text-muted hover:text-foreground"
                        }`}
                      >
                        {CATEGORY_META[cat].shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {incompleteTasks.map((task) => {
                    const selected = task.id === selectedTaskId;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleSelectExisting(task.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                          selected
                            ? "border-accent/45 bg-accent-soft/70 text-foreground"
                            : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground"
                        }`}
                      >
                        <span className="truncate font-medium">{task.title}</span>
                        <Badge variant={selected ? "accent" : "subtle"}>
                          {task.status === "started"
                            ? "Started"
                            : CATEGORY_META[task.category].shortLabel}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="micro-step-input">Tiny 5-minute starting action</Label>
              <Textarea
                id="micro-step-input"
                placeholder="Make it absurdly small — e.g., Open the notebook and read 3 lines."
                value={microStep}
                onChange={(e) => {
                  setMicroStep(e.target.value);
                  setFormError(null);
                }}
                maxLength={200}
                className="min-h-[72px]"
              />
              <div className="space-y-1.5">
                <p className="flex items-center gap-1 text-[11px] text-muted-subtle">
                  <Sparkles className="h-3 w-3 text-accent" />
                  Quick prompts:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MICRO_STEP_SUGGESTIONS.slice(0, 3).map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        setMicroStep(suggestion);
                        setFormError(null);
                      }}
                      className="rounded-lg border border-border bg-surface px-2.5 py-1 text-left text-[11px] text-muted transition-colors hover:border-border-strong hover:text-foreground cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleLaunchTimer} size="sm">
                <Play className="h-3.5 w-3.5 fill-current" />
                Start 5:00 Timer
              </Button>
            </div>
          </div>
        )}

        {step === "timer" && activeTask && (
          <div className="space-y-5">
            <div className="rounded-xl border border-border bg-surface p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-subtle">
                {activeTask.title}
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {microStep}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative flex h-40 w-40 items-center justify-center">
                <svg className="h-40 w-40 -rotate-90" viewBox="0 0 160 160">
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="#232A26"
                    strokeWidth="8"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="#A3FF65"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-linear"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className="font-mono text-3xl font-semibold tracking-tight text-foreground tabular-nums"
                    aria-live="polite"
                  >
                    {formatTimer(secondsLeft)}
                  </span>
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-subtle">
                    {secondsLeft === 0 ? "Done" : isRunning ? "Locked in" : "Paused"}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsRunning((prev) => !prev)}
                  disabled={secondsLeft === 0}
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Resume
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsRunning(false);
                    setSecondsLeft(FIVE_MINUTES);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 pt-2 border-t border-border">
              <Button
                variant="secondary"
                onClick={() => handleOutcome("started")}
                className="w-full"
              >
                Mark as Started (+10 XP)
              </Button>
              <Button
                onClick={() => handleOutcome("completed")}
                className="w-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Completed (+25 XP)
              </Button>
            </div>
          </div>
        )}

        {step === "done" && activeTask && (
          <div className="space-y-5 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent-soft text-accent">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {activeTask.title}
              </p>
              <p className="mt-1 text-xs text-muted">
                {lastOutcome === "completed"
                  ? "Marked complete. Your streak, daily progress, and XP have been updated."
                  : "Marked started. Breaking inertia is the hardest part — keep going whenever you're ready."}
              </p>
            </div>
            <div className="flex justify-center gap-2.5">
              <Button variant="secondary" size="sm" onClick={() => setStep("setup")}>
                Start Another
              </Button>
              <Button size="sm" onClick={() => onOpenChange(false)}>
                Back to Dashboard
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
