"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Zap,
  ListTodo,
} from "lucide-react";
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  PRIORITY_META,
} from "@/lib/constants/dashboard";
import { formatMonthDay } from "@/lib/date";
import type { AddTaskInput } from "@/hooks/use-dashboard";
import type { LifeCategory, TaskItem, TaskPriority } from "@/types";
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

interface TaskPanelProps {
  tasks: TaskItem[];
  selectedDate: string;
  isToday: boolean;
  onAddTask: (input: AddTaskInput) => TaskItem | null;
  onToggleComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onStartNow: (taskId: string) => void;
}

export function TaskPanel({
  tasks,
  selectedDate,
  isToday,
  onAddTask,
  onToggleComplete,
  onDeleteTask,
  onStartNow,
}: TaskPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<LifeCategory>("discipline");
  const [priority, setPriority] = useState<TaskPriority>("high");
  const [dueDate, setDueDate] = useState(selectedDate);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setDueDate(selectedDate);
  }, [selectedDate]);

  const doneCount = tasks.filter((t) => t.status === "completed").length;

  const handleOpenForm = () => {
    setDueDate(selectedDate);
    setFormError(null);
    setShowForm((prev) => !prev);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) {
      setFormError("Enter a task title.");
      return;
    }

    onAddTask({
      title: clean,
      category,
      priority,
      dueDate: dueDate || selectedDate,
    });
    setTitle("");
    setFormError(null);
    setShowForm(false);
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-4">
        <div className="min-w-0">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <span>{isToday ? "Today's Tasks" : `Tasks · ${formatMonthDay(selectedDate)}`}</span>
            {tasks.length > 0 && (
              <Badge variant="subtle" className="tabular-nums">
                {doneCount}/{tasks.length}
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="mt-1">
            High-leverage commitments for the selected day.
          </CardDescription>
        </div>

        <Button
          type="button"
          size="sm"
          className="shrink-0"
          variant={showForm ? "secondary" : "default"}
          onClick={handleOpenForm}
        >
          <Plus className="h-3.5 w-3.5" />
          Add task
        </Button>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-xl border border-border-strong bg-surface p-3.5"
          >
            <Input
              placeholder="What matters most? e.g., Complete AI lab record"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormError(null);
              }}
              maxLength={120}
              autoFocus
            />

            <div className="grid gap-2 sm:grid-cols-3">
              <select
                aria-label="Task category"
                value={category}
                onChange={(e) => setCategory(e.target.value as LifeCategory)}
                className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Task priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>

              <Input
                type="date"
                aria-label="Task due date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-9 px-2.5 text-xs"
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
                onClick={() => {
                  setShowForm(false);
                  setFormError(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save task
              </Button>
            </div>
          </form>
        )}

        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface/40 px-4 py-10 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card-elevated text-muted-subtle">
              <ListTodo className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No tasks scheduled for this date
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted">
              Add 1 to 3 clear priorities so your day stays focused instead of cluttered.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => {
              const completed = task.status === "completed";
              const started = task.status === "started";
              const cat = CATEGORY_META[task.category];
              const prio = PRIORITY_META[task.priority];

              return (
                <li
                  key={task.id}
                  className={cn(
                    "group flex items-start gap-3 rounded-xl border p-3 transition-colors",
                    completed
                      ? "border-border/70 bg-surface/50"
                      : "border-border bg-surface hover:border-border-strong"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onToggleComplete(task.id)}
                    aria-label={
                      completed ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`
                    }
                    className="mt-0.5 shrink-0 text-muted-subtle transition-colors hover:text-accent cursor-pointer"
                  >
                    {completed ? (
                      <CheckCircle2 className="h-5 w-5 text-accent" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-sm font-medium leading-snug break-words",
                        completed ? "text-muted-subtle line-through" : "text-foreground"
                      )}
                    >
                      {task.title}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-subtle">
                        <span className={cn("h-1.5 w-1.5 rounded-full", cat.dotClass)} />
                        {cat.shortLabel}
                      </span>
                      <Badge variant={prio.badgeVariant} className="text-[10px] px-2 py-0">
                        {prio.label}
                      </Badge>
                      {started && (
                        <Badge variant="accent" className="text-[10px] px-2 py-0">
                          Started
                        </Badge>
                      )}
                    </div>

                    {task.microStep && !completed && (
                      <p className="mt-1.5 text-[11px] text-muted line-clamp-1">
                        First step: {task.microStep}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {!completed && (
                      <button
                        type="button"
                        onClick={() => onStartNow(task.id)}
                        title="Launch START NOW 5-min timer"
                        aria-label={`Start "${task.title}" now`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-accent/25 bg-accent-soft px-2 text-[11px] font-medium text-accent transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer"
                      >
                        <Zap className="h-3 w-3" />
                        <span className="hidden sm:inline">Start</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-subtle transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
