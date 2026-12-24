"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import type { WeeklyActivityPoint } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface WeeklyActivityCardProps {
  data: WeeklyActivityPoint[];
}

export function WeeklyActivityCard({ data }: WeeklyActivityCardProps) {
  const totalActions = data.reduce((sum, pt) => sum + pt.totalActions, 0);
  const totalXp = data.reduce((sum, pt) => sum + pt.xpEarned, 0);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-accent" />
            Weekly Activity
          </CardTitle>
          <CardDescription className="mt-1 tabular-nums">
            {totalActions > 0 || totalXp > 0
              ? `${totalActions} completions · ${totalXp} XP earned (7 days)`
              : "Completed tasks and habits across the last 7 days."}
          </CardDescription>
        </div>
        <Badge variant="subtle" className="tabular-nums">
          7-day
        </Badge>
      </CardHeader>

      <CardContent className="flex-1">
        {totalActions === 0 ? (
          <div className="flex h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface/40 px-4 text-center">
            <BarChart3 className="mb-2 h-5 w-5 text-muted-subtle" />
            <p className="text-sm font-medium text-foreground">
              No completed actions in this window
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted">
              Check off a task or habit to light up your weekly consistency bars.
            </p>
          </div>
        ) : (
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 10, right: 8, left: -24, bottom: 0 }}
              >
                <CartesianGrid stroke="#232A26" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#66736B", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#66736B", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(163, 255, 101, 0.06)" }}
                  contentStyle={{
                    backgroundColor: "#1A211D",
                    border: "1px solid #2E3832",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#F2F5F3",
                  }}
                />
                <Bar
                  dataKey="tasksCompleted"
                  name="Tasks"
                  stackId="activity"
                  fill="#A3FF65"
                  radius={[0, 0, 4, 4]}
                />
                <Bar
                  dataKey="habitsCompleted"
                  name="Habits"
                  stackId="activity"
                  fill="#3C5932"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
