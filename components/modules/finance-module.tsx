"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  BookOpen,
  Check,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { useModuleStore } from "@/hooks/use-module-store";
import { formatMonthDay, getTodayKey } from "@/lib/date";
import { uid } from "@/lib/services/storage-adapter";
import { createEmptyFinance, sanitizeFinance } from "@/lib/services/module-schemas";
import type {
  FinanceMilestone,
  FinanceState,
  FinanceTransaction,
  SavingsGoal,
} from "@/types/modules";
import { cn } from "@/lib/utils";
import { ModuleHeader } from "@/components/modules/module-header";
import { TabsBar } from "@/components/ui/tabs-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

type FinanceTab = "ledger" | "savings" | "budgets" | "reports" | "learning";

const EXPENSE_CATEGORIES = ["Food", "Transport", "Academics", "Hardware/Tech", "Health", "Personal", "Other"];
const INCOME_CATEGORIES = ["Allowance", "Freelance", "Internship", "Gift", "Other"];

function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function FinanceModule() {
  const store = useModuleStore<FinanceState>("finance", createEmptyFinance, sanitizeFinance);
  const today = getTodayKey();
  const currentMonth = today.slice(0, 7); // YYYY-MM

  const [tab, setTab] = useState<FinanceTab>("ledger");
  const [monthFilter, setMonthFilter] = useState(currentMonth);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Transaction form
  const [txType, setTxType] = useState<FinanceTransaction["type"]>("expense");
  const [txTitle, setTxTitle] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txCat, setTxCat] = useState("Food");
  const [txDate, setTxDate] = useState(today);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);

  // Savings form
  const [sgTitle, setSgTitle] = useState("");
  const [sgSaved, setSgSaved] = useState("0");
  const [sgTarget, setSgTarget] = useState("");
  const [editingSgId, setEditingSgId] = useState<string | null>(null);

  // Budget form
  const [bgCat, setBgCat] = useState("Food");
  const [bgLimit, setBgLimit] = useState("");

  // Learning milestones
  const [lmTitle, setLmTitle] = useState("");
  const [lmDesc, setLmDesc] = useState("");

  const monthTransactions = useMemo(
    () =>
      store.data.transactions.filter(
        (t) => !monthFilter || t.date.startsWith(monthFilter)
      ),
    [store.data.transactions, monthFilter]
  );

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthTransactions
      .filter(
        (t) =>
          (typeFilter === "all" || t.type === typeFilter) &&
          (!q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [monthTransactions, typeFilter, search]);

  const monthIncome = useMemo(
    () => monthTransactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );
  const monthExpense = useMemo(
    () => monthTransactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );
  const netBalance = monthIncome - monthExpense;
  const totalSaved = useMemo(
    () => store.data.savingsGoals.reduce((s, g) => s + g.saved, 0),
    [store.data.savingsGoals]
  );

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    monthTransactions
      .filter((t) => t.type === "expense")
      .forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amount));
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthTransactions]);

  if (store.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const handleSaveTx = (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(txAmount);
    if (!txTitle.trim() || !Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter a description and positive amount.");
      return;
    }
    const item: FinanceTransaction = {
      id: editingTxId ?? uid("tx"),
      type: txType,
      date: txDate,
      amount: Math.round(amount),
      category: txCat,
      title: txTitle.trim(),
    };
    store.update((p) => ({
      ...p,
      transactions: editingTxId
        ? p.transactions.map((x) => (x.id === editingTxId ? item : x))
        : [item, ...p.transactions],
    }));
    setTxTitle("");
    setTxAmount("");
    setEditingTxId(null);
    setFormError(null);
  };

  const handleSaveGoal = (e: FormEvent) => {
    e.preventDefault();
    const target = Number(sgTarget);
    if (!sgTitle.trim() || !Number.isFinite(target) || target <= 0) {
      setFormError("Enter a savings goal title and positive target.");
      return;
    }
    const item: SavingsGoal = {
      id: editingSgId ?? uid("sg"),
      title: sgTitle.trim(),
      saved: Math.max(0, Number(sgSaved) || 0),
      target: Math.round(target),
    };
    store.update((p) => ({
      ...p,
      savingsGoals: editingSgId
        ? p.savingsGoals.map((x) => (x.id === editingSgId ? item : x))
        : [item, ...p.savingsGoals],
    }));
    setSgTitle("");
    setSgSaved("0");
    setSgTarget("");
    setEditingSgId(null);
    setFormError(null);
  };

  const handleSaveBudget = (e: FormEvent) => {
    e.preventDefault();
    const limit = Number(bgLimit);
    if (!Number.isFinite(limit) || limit <= 0) {
      setFormError("Enter a positive monthly limit.");
      return;
    }
    store.update((p) => ({
      ...p,
      budgets: [
        ...p.budgets.filter((b) => b.category !== bgCat),
        { category: bgCat, monthlyLimit: Math.round(limit) },
      ],
    }));
    setBgLimit("");
    setFormError(null);
  };

  const handleAddMilestone = (e: FormEvent) => {
    e.preventDefault();
    if (!lmTitle.trim()) return;
    const item: FinanceMilestone = {
      id: uid("fm"),
      title: lmTitle.trim(),
      description: lmDesc.trim() || undefined,
      completed: false,
    };
    store.update((p) => ({ ...p, milestones: [item, ...p.milestones] }));
    setLmTitle("");
    setLmDesc("");
  };

  const categoriesForForm = txType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="wallet"
        badgeText="F · FINANCE"
        title="Personal Finance"
        description="Private student ledger for allowances, expenses, savings goals, monthly budgets, reports, and money literacy milestones."
        source={store.source}
        error={store.error ?? formError}
        action={
          <Input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="h-9 w-40 text-xs"
          />
        }
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Income ({monthFilter})</p>
          <p className="mt-1.5 text-xl font-semibold text-accent tabular-nums">{formatINR(monthIncome)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Expenses ({monthFilter})</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{formatINR(monthExpense)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Net Cashflow</p>
          <p className={cn("mt-1.5 text-xl font-semibold tabular-nums", netBalance >= 0 ? "text-foreground" : "text-destructive")}>
            {formatINR(netBalance)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Total Saved</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{formatINR(totalSaved)}</p>
        </Card>
      </div>

      <TabsBar<FinanceTab>
        ariaLabel="Finance sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setFormError(null);
        }}
        tabs={[
          { id: "ledger", label: "Income & Expenses", count: monthTransactions.length },
          { id: "savings", label: "Savings Goals", count: store.data.savingsGoals.length },
          { id: "budgets", label: "Monthly Budgets", count: store.data.budgets.length },
          { id: "reports", label: "Visual Reports" },
          { id: "learning", label: "Learning", count: store.data.milestones.length },
        ]}
      />

      {tab === "ledger" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-accent" />
                Transactions Ledger
              </CardTitle>
              <CardDescription>Log allowances, freelance income, and daily expenses in INR.</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 flex-1 min-w-[140px] sm:w-36 sm:flex-none text-xs" />
              <select aria-label="Filter transactions by type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground">
                <option value="all">All</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveTx} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6 rounded-xl border border-border bg-surface p-3.5 items-end">
              <select
                value={txType}
                onChange={(e) => {
                  const next = e.target.value as FinanceTransaction["type"];
                  setTxType(next);
                  setTxCat(next === "expense" ? "Food" : "Allowance");
                }}
                className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
              <Input placeholder="Description" value={txTitle} onChange={(e) => setTxTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <Input type="number" min={1} placeholder="Amount ₹" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} className="h-9 text-xs" required />
              <select value={txCat} onChange={(e) => setTxCat(e.target.value)} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                {categoriesForForm.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <Button type="submit" size="sm" className="h-9">{editingTxId ? "Update" : "Add"}</Button>
            </form>

            {filteredTx.length === 0 ? (
              <EmptyState icon={<Wallet className="h-4 w-4" />} title="No transactions in this view" description="Record your real income or spending above to build accurate monthly insights." />
            ) : (
              <ul className="space-y-2">
                {filteredTx.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{t.title}</p>
                      <div className="flex items-center gap-2 text-[11px] text-muted-subtle">
                        <Badge variant="subtle">{t.category}</Badge>
                        <span>{formatMonthDay(t.date)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={cn("font-mono text-sm font-semibold tabular-nums", t.type === "income" ? "text-accent" : "text-foreground")}>
                        {t.type === "income" ? "+" : "−"}{formatINR(t.amount)}
                      </span>
                      <button type="button" aria-label="Edit transaction" onClick={() => { setEditingTxId(t.id); setTxType(t.type); setTxTitle(t.title); setTxAmount(String(t.amount)); setTxCat(t.category); setTxDate(t.date); }} className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete transaction" onClick={() => store.update((p) => ({ ...p, transactions: p.transactions.filter((x) => x.id !== t.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "savings" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PiggyBank className="h-4 w-4 text-accent" />
              Savings Goals
            </CardTitle>
            <CardDescription>Track hardware funds, emergency buffers, and course savings.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveGoal} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Goal (e.g., STM32 Dev Kit)" value={sgTitle} onChange={(e) => setSgTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <Input type="number" min={1} placeholder="Target ₹" value={sgTarget} onChange={(e) => setSgTarget(e.target.value)} className="h-9 text-xs" required />
              <Button type="submit" size="sm" className="h-9">{editingSgId ? "Update" : "Add goal"}</Button>
            </form>

            {store.data.savingsGoals.length === 0 ? (
              <EmptyState icon={<PiggyBank className="h-4 w-4" />} title="No savings goals yet" description="Create a concrete goal like an embedded dev board or emergency buffer." />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {store.data.savingsGoals.map((g) => {
                  const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
                  return (
                    <div key={g.id} className="rounded-xl border border-border bg-surface p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{g.title}</p>
                          <p className="text-xs text-muted-subtle tabular-nums">{formatINR(g.saved)} / {formatINR(g.target)} · {pct}%</p>
                        </div>
                        <div className="flex gap-1">
                          <button type="button" aria-label="Edit goal" onClick={() => { setEditingSgId(g.id); setSgTitle(g.title); setSgSaved(String(g.saved)); setSgTarget(String(g.target)); }} className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" aria-label="Delete goal" onClick={() => store.update((p) => ({ ...p, savingsGoals: p.savingsGoals.filter((x) => x.id !== g.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-card-elevated">
                        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[100, 500, 1000].map((amt) => (
                          <Button key={amt} type="button" size="sm" variant="secondary" className="h-7 px-2.5 text-[11px]" onClick={() => store.update((p) => ({ ...p, savingsGoals: p.savingsGoals.map((x) => (x.id === g.id ? { ...x, saved: x.saved + amt } : x)) }))}>
                            +₹{amt}
                          </Button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "budgets" && (
        <Card>
          <CardHeader>
            <CardTitle>Monthly Category Budgets</CardTitle>
            <CardDescription>Compare real {monthFilter} spending against your limits.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveBudget} className="grid gap-2.5 sm:grid-cols-3 rounded-xl border border-border bg-surface p-3.5 items-end">
              <select value={bgCat} onChange={(e) => setBgCat(e.target.value)} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <Input type="number" min={1} placeholder="Monthly limit ₹" value={bgLimit} onChange={(e) => setBgLimit(e.target.value)} className="h-9 text-xs" required />
              <Button type="submit" size="sm" className="h-9">Set limit</Button>
            </form>
            {store.data.budgets.length === 0 ? (
              <EmptyState title="No budgets configured" description="Set simple monthly caps for Food, Transport, or Tech." />
            ) : (
              <div className="space-y-3">
                {store.data.budgets.map((b) => {
                  const spent = monthTransactions
                    .filter((t) => t.type === "expense" && t.category === b.category)
                    .reduce((s, t) => s + t.amount, 0);
                  const pct = Math.min(100, Math.round((spent / b.monthlyLimit) * 100));
                  const over = spent > b.monthlyLimit;
                  return (
                    <div key={b.category} className="rounded-xl border border-border bg-surface p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-foreground">{b.category}</span>
                        <div className="flex items-center gap-2">
                          <span className={cn("font-mono text-xs tabular-nums", over ? "text-destructive" : "text-muted")}>
                            {formatINR(spent)} / {formatINR(b.monthlyLimit)}
                          </span>
                          <button type="button" aria-label={`Remove ${b.category} budget`} onClick={() => store.update((p) => ({ ...p, budgets: p.budgets.filter((x) => x.category !== b.category) }))} className="text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-card-elevated">
                        <div className={cn("h-full rounded-full transition-all", over ? "bg-destructive" : "bg-accent")} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "reports" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-accent" />
                Income vs Expenses ({monthFilter})
              </CardTitle>
              <CardDescription>Computed directly from logged transactions.</CardDescription>
            </CardHeader>
            <CardContent>
              {monthIncome === 0 && monthExpense === 0 ? (
                <EmptyState icon={<BarChart3 className="h-4 w-4" />} title="No data for this month" description="Add income or expenses to generate your cashflow comparison." />
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[{ name: "Income", amount: monthIncome }, { name: "Expenses", amount: monthExpense }]}>
                      <CartesianGrid stroke="#232A26" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#93A098", fontSize: 12 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: "#66736B", fontSize: 11 }} />
                      <Tooltip contentStyle={{ backgroundColor: "#1A211D", border: "1px solid #2E3832", borderRadius: "12px", fontSize: "12px", color: "#F2F5F3" }} formatter={(v) => [formatINR(Number(v)), "Amount"]} />
                      <Bar dataKey="amount" fill="#A3FF65" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Spending by Category ({monthFilter})</CardTitle>
              <CardDescription>Where your money actually went this month.</CardDescription>
            </CardHeader>
            <CardContent>
              {expenseByCategory.length === 0 ? (
                <EmptyState title="No expenses logged" description="Log expenses to inspect category totals." />
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={expenseByCategory} layout="vertical" margin={{ left: 16 }}>
                      <CartesianGrid stroke="#232A26" strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#66736B", fontSize: 11 }} />
                      <YAxis type="category" dataKey="category" axisLine={false} tickLine={false} tick={{ fill: "#93A098", fontSize: 11 }} width={86} />
                      <Tooltip contentStyle={{ backgroundColor: "#1A211D", border: "1px solid #2E3832", borderRadius: "12px", fontSize: "12px", color: "#F2F5F3" }} formatter={(v) => [formatINR(Number(v)), "Spent"]} />
                      <Bar dataKey="amount" fill="#A3FF65" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "learning" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-accent" />
              Financial Learning Milestones
            </CardTitle>
            <CardDescription>Track personal finance fundamentals like budgeting, UPI awareness, index investing, and tax basics.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddMilestone} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Learning milestone" value={lmTitle} onChange={(e) => setLmTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <Input placeholder="Notes (optional)" value={lmDesc} onChange={(e) => setLmDesc(e.target.value)} className="h-9 text-xs" />
              <Button type="submit" size="sm" className="h-9"><Plus className="h-3.5 w-3.5" /> Add</Button>
            </form>
            {store.data.milestones.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-4 w-4" />} title="No financial milestones yet" description="Add topics you want to master while building strong student money habits." />
            ) : (
              <ul className="space-y-2">
                {store.data.milestones.map((m) => (
                  <li key={m.id} className={cn("flex items-center justify-between gap-3 rounded-xl border p-3.5", m.completed ? "border-accent/30 bg-accent-soft/45" : "border-border bg-surface")}>
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => store.update((p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, completed: !x.completed, completedAt: !x.completed ? today : undefined } : x)) }))}
                        aria-label={`Toggle ${m.title}`}
                        className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer", m.completed ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                      >
                        {m.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                      <div className="min-w-0">
                        <p className={cn("truncate text-sm font-medium", m.completed ? "text-foreground" : "text-muted")}>{m.title}</p>
                        {m.description && <p className="text-xs text-muted-subtle">{m.description}</p>}
                      </div>
                    </div>
                    <button type="button" aria-label="Delete milestone" onClick={() => store.update((p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
