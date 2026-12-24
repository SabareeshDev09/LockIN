"use client";

import { CalendarClock, ArrowRight, CheckCircle2, Trash2 } from "lucide-react";
import { CATEGORY_META } from "@/lib/constants/dashboard";
import { formatMonthDay } from "@/lib/date";
import type { TaskItem } from "@/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface UpcomingTasksCardProps {
  tasks: TaskItem[];
  targetDate: string;
  onMoveToDate: (taskId: string, dateKey: string) => void;
  onToggleComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export function UpcomingTasksCard({
  tasks,
  targetDate,
  onMoveToDate,
  onToggleComplete,
  onDeleteTask,
}: UpcomingTasksCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-accent" />
            Upcoming Tasks
          </CardTitle>
          <Badge variant="subtle" className="tabular-nums">
            {tasks.length}
          </Badge>
        </div>
        <CardDescription>
          Scheduled after {formatMonthDay(targetDate)}.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1">
        {tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-surface/40 px-4 py-8 text-center">
            <p className="text-xs font-medium text-foreground">
              No upcoming tasks scheduled
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Set a future due date when adding a task to see it here.
            </p>
          </div>
        ) : (
          <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {tasks.map((task) => {
              const cat = CATEGORY_META[task.category];
              return (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {task.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-subtle">
                      <span className="font-mono text-muted">
                        {formatMonthDay(task.dueDate)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className={cn("h-1.5 w-1.5 rounded-full", cat.dotClass)} />
                        {cat.shortLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onMoveToDate(task.id, targetDate)}
                      title={`Move to ${formatMonthDay(targetDate)}`}
                      aria-label={`Move "${task.title}" to selected date`}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2 text-[10px] font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground cursor-pointer"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleComplete(task.id)}
                      aria-label={`Complete "${task.title}"`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-subtle transition-colors hover:text-accent cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-subtle transition-colors hover:text-destructive cursor-pointer"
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
