"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, Scale, Trash2 } from "lucide-react";
import { formatMonthDay } from "@/lib/date";
import type { LogWeightInput } from "@/hooks/use-dashboard";
import type { WeightEntry } from "@/types";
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

interface WeightChartCardProps {
  entries: WeightEntry[];
  baselineWeightKg: number;
  selectedDate: string;
  todayKey: string;
  onLogWeight: (input: LogWeightInput) => { ok: boolean; error?: string };
  onDeleteWeight: (id: string) => void;
}

export function WeightChartCard({
  entries,
  baselineWeightKg,
  selectedDate,
  todayKey,
  onLogWeight,
  onDeleteWeight,
}: WeightChartCardProps) {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(selectedDate);
  const [weight, setWeight] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const first = sorted.length > 0 ? sorted[0] : null;
  const delta =
    latest && first && sorted.length > 1
      ? Number((latest.weightKg - first.weightKg).toFixed(1))
      : null;

  const chartData = sorted.map((entry) => ({
    id: entry.id,
    label: formatMonthDay(entry.date),
    weightKg: entry.weightKg,
  }));

  const handleOpen = () => {
    setDate(selectedDate);
    setFormError(null);
    setShowForm((prev) => !prev);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numeric = Number(weight);
    const result = onLogWeight({ date, weightKg: numeric });
    if (!result.ok) {
      setFormError(result.error ?? "Invalid weight entry.");
      return;
    }
    setWeight("");
    setFormError(null);
    setShowForm(false);
  };

  const weights = sorted.map((e) => e.weightKg);
  const minDomain = weights.length > 0 ? Math.floor(Math.min(...weights) - 2) : 0;
  const maxDomain = weights.length > 0 ? Math.ceil(Math.max(...weights) + 2) : 120;

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-4 w-4 shrink-0 text-accent" />
            Weight Progress
          </CardTitle>
          <CardDescription className="mt-1">
            {latest ? (
              <span className="tabular-nums">
                Latest: <strong className="text-foreground">{latest.weightKg} kg</strong>
                {delta !== null && (
                  <span className={delta <= 0 ? "text-accent ml-2" : "text-muted ml-2"}>
                    ({delta > 0 ? "+" : ""}{delta} kg since start)
                  </span>
                )}
              </span>
            ) : (
              <span>Profile baseline: {baselineWeightKg} kg · No weigh-ins logged yet</span>
            )}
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
          Log
        </Button>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto] items-end rounded-xl border border-border-strong bg-surface p-3"
          >
            <div className="space-y-1">
              <Label htmlFor="weight-date">Date</Label>
              <Input
                id="weight-date"
                type="date"
                value={date}
                max={todayKey}
                onChange={(e) => {
                  setDate(e.target.value);
                  setFormError(null);
                }}
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="weight-kg">Weight (kg)</Label>
              <Input
                id="weight-kg"
                type="number"
                step="0.1"
                min={30}
                max={300}
                placeholder={`e.g., ${baselineWeightKg}`}
                value={weight}
                onChange={(e) => {
                  setWeight(e.target.value);
                  setFormError(null);
                }}
                className="h-9 text-xs"
                required
              />
            </div>
            <Button type="submit" size="sm" className="h-9">
              Save
            </Button>
            {formError && (
              <p role="alert" className="text-xs text-destructive sm:col-span-3">
                {formError}
              </p>
            )}
          </form>
        )}

        {chartData.length === 0 ? (
          <div className="flex h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface/40 px-4 text-center">
            <Scale className="mb-2 h-5 w-5 text-muted-subtle" />
            <p className="text-sm font-medium text-foreground">
              No weigh-ins recorded yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted">
              Log your first real weigh-in to plot your trend line toward a lean athletic physique.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="weightAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A3FF65" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#A3FF65" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#232A26" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#66736B", fontSize: 11 }}
                  />
                  <YAxis
                    domain={[minDomain, maxDomain]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#66736B", fontSize: 11 }}
                    width={42}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1A211D",
                      border: "1px solid #2E3832",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#F2F5F3",
                    }}
                    formatter={(val) => [`${val} kg`, "Weight"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="weightKg"
                    stroke="#A3FF65"
                    strokeWidth={2}
                    fill="url(#weightAreaFill)"
                    dot={{ r: 3.5, fill: "#A3FF65", stroke: "#090B0A", strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: "#A3FF65" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {latest && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
                <span className="text-muted">
                  Latest entry:{" "}
                  <strong className="text-foreground tabular-nums">
                    {latest.weightKg} kg
                  </strong>{" "}
                  <span className="text-muted-subtle">({formatMonthDay(latest.date)})</span>
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteWeight(latest.id)}
                  aria-label="Delete latest weight entry"
                  className="inline-flex items-center gap-1 text-muted-subtle hover:text-destructive transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
