"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Award,
  Check,
  Code2,
  Cpu,
  FolderGit2,
  Flag,
  Pencil,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react";
import {
  CAREER_ACHIEVEMENTS,
  CAREER_DOMAINS,
  DEFAULT_CAREER_MISSIONS,
} from "@/lib/constants/career-roadmap";
import { useModuleStore } from "@/hooks/use-module-store";
import { formatMonthDay, getTodayKey } from "@/lib/date";
import { uid } from "@/lib/services/storage-adapter";
import { createEmptyCareer, sanitizeCareer } from "@/lib/services/module-schemas";
import { DEFAULT_PROGRESS_SETTINGS, getRankTitle } from "@/lib/constants/progress";
import { omitRecordKeys } from "@/lib/firebase/sanitize";
import type {
  CareerDomainId,
  CareerMilestone,
  CareerMission,
  CareerProjectDoc,
  CareerState,
} from "@/types/modules";
import { cn } from "@/lib/utils";
import { ModuleHeader } from "@/components/modules/module-header";
import { TabsBar } from "@/components/ui/tabs-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

type CareerTab = "roadmap" | "projects" | "milestones" | "achievements";

export function CareerModule() {
  const store = useModuleStore<CareerState>("career", createEmptyCareer, sanitizeCareer);
  const today = getTodayKey();

  const [tab, setTab] = useState<CareerTab>("roadmap");
  const [domainFilter, setDomainFilter] = useState<CareerDomainId | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "done">("all");
  const [formError, setFormError] = useState<string | null>(null);

  // Custom mission form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [cmDomain, setCmDomain] = useState<CareerDomainId>("c-fundamentals");
  const [cmTitle, setCmTitle] = useState("");
  const [cmDesc, setCmDesc] = useState("");
  const [cmXp, setCmXp] = useState("50");

  // Per-mission notes editor
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  // Project form
  const [pTitle, setPTitle] = useState("");
  const [pDomain, setPDomain] = useState<CareerDomainId>("projects-sim");
  const [pStatus, setPStatus] = useState<CareerProjectDoc["status"]>("idea");
  const [pHw, setPHw] = useState("");
  const [pSummary, setPSummary] = useState("");
  const [pRepo, setPRepo] = useState("");
  const [pLearn, setPLearn] = useState("");
  const [editingPId, setEditingPId] = useState<string | null>(null);

  // Milestone form
  const [msTitle, setMsTitle] = useState("");
  const [msDate, setMsDate] = useState("");
  const [msNote, setMsNote] = useState("");
  const [editingMsId, setEditingMsId] = useState<string | null>(null);

  const allMissions = useMemo<CareerMission[]>(
    () => [...DEFAULT_CAREER_MISSIONS, ...store.data.customMissions],
    [store.data.customMissions]
  );

  const completedSet = useMemo(
    () => new Set(store.data.completedMissionIds),
    [store.data.completedMissionIds]
  );

  const xpRules = DEFAULT_PROGRESS_SETTINGS.xpRules;
  const totalXp = useMemo(
    () =>
      allMissions
        .filter((m) => completedSet.has(m.id))
        .reduce((s, m) => {
          const isMajor = m.difficulty === "Advanced" || m.xp >= 90;
          return s + (isMajor ? Math.max(m.xp, xpRules.majorMissionXp) : m.xp);
        }, 0) +
      store.data.projects.length * xpRules.projectDocXp,
    [allMissions, completedSet, store.data.projects.length, xpRules.majorMissionXp, xpRules.projectDocXp]
  );

  const levelStep = xpRules.levelXpStep;
  const questLevel = Math.floor(totalXp / levelStep) + 1;
  const questRank = getRankTitle(questLevel);
  const levelPct = Math.round(((totalXp % levelStep) / levelStep) * 100);

  const filteredMissions = useMemo(
    () =>
      allMissions.filter((m) => {
        if (domainFilter !== "all" && m.domainId !== domainFilter) return false;
        const isDone = completedSet.has(m.id);
        if (statusFilter === "done" && !isDone) return false;
        if (statusFilter === "open" && isDone) return false;
        return true;
      }),
    [allMissions, domainFilter, statusFilter, completedSet]
  );

  const unlockedAchievements = useMemo(
    () =>
      CAREER_ACHIEVEMENTS.filter((a) =>
        a.check(completedSet, store.data.projects.length)
      ),
    [completedSet, store.data.projects.length]
  );

  if (store.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const toggleMission = (id: string) => {
    const completionDate = getTodayKey();
    store.update((p) => {
      const exists = p.completedMissionIds.includes(id);
      const currentDates = p.completedMissionDates ?? {};
      return {
        ...p,
        completedMissionIds: exists
          ? p.completedMissionIds.filter((x) => x !== id)
          : [...p.completedMissionIds, id],
        completedMissionDates: exists
          ? omitRecordKeys(currentDates, [id])
          : { ...currentDates, [id]: completionDate },
      };
    });
  };

  const handleAddCustomMission = (e: FormEvent) => {
    e.preventDefault();
    if (!cmTitle.trim()) {
      setFormError("Enter a mission title.");
      return;
    }
    const item: CareerMission = {
      id: uid("cm"),
      domainId: cmDomain,
      title: cmTitle.trim(),
      description: cmDesc.trim() || "Personal learning mission.",
      xp: Math.max(10, Math.min(300, Number(cmXp) || 50)),
      difficulty: "Intermediate",
      isCustom: true,
    };
    store.update((p) => ({ ...p, customMissions: [item, ...p.customMissions] }));
    setCmTitle("");
    setCmDesc("");
    setCmXp("50");
    setShowCustomForm(false);
    setFormError(null);
  };

  const handleSaveProject = (e: FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim() || !pSummary.trim()) {
      setFormError("Enter a project title and summary.");
      return;
    }
    const item: CareerProjectDoc = {
      id: editingPId ?? uid("prj"),
      title: pTitle.trim(),
      domainId: pDomain,
      status: pStatus,
      hardwareOrSim: pHw.trim() || "Simulation",
      summary: pSummary.trim(),
      repoUrl: pRepo.trim() || undefined,
      learnings: pLearn.trim() || undefined,
      updatedAt: today,
    };
    store.update((p) => ({
      ...p,
      projects: editingPId
        ? p.projects.map((x) => (x.id === editingPId ? item : x))
        : [item, ...p.projects],
    }));
    setPTitle("");
    setPHw("");
    setPSummary("");
    setPRepo("");
    setPLearn("");
    setEditingPId(null);
    setFormError(null);
  };

  const handleSaveMilestone = (e: FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) {
      setFormError("Enter a career milestone title.");
      return;
    }
    const item: CareerMilestone = {
      id: editingMsId ?? uid("cms"),
      title: msTitle.trim(),
      targetDate: msDate || undefined,
      note: msNote.trim() || undefined,
      completed: editingMsId
        ? store.data.milestones.find((m) => m.id === editingMsId)?.completed ?? false
        : false,
    };
    store.update((p) => ({
      ...p,
      milestones: editingMsId
        ? p.milestones.map((x) => (x.id === editingMsId ? item : x))
        : [item, ...p.milestones],
    }));
    setMsTitle("");
    setMsDate("");
    setMsNote("");
    setEditingMsId(null);
    setFormError(null);
  };

  const doneMissionsCount = allMissions.filter((m) => completedSet.has(m.id)).length;
  const roadmapPct = Math.round((doneMissionsCount / Math.max(1, allMissions.length)) * 100);

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="code-2"
        badgeText="D · CAREER QUEST"
        title="Automotive Embedded Systems"
        description="Your personalized engineering quest — from C & Cortex-M fundamentals to CAN, AUTOSAR, and portfolio-ready simulations."
        source={store.source}
        error={store.error ?? formError}
      />

      {/* XP & Quest Summary */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Engineer Rank</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            Level {questLevel}
          </p>
          <p className="text-[11px] text-accent font-medium">{questRank}</p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${levelPct}%` }} />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Quest XP</p>
          <p className="mt-1.5 text-xl font-semibold text-accent tabular-nums">{totalXp} XP</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">{totalXp % levelStep}/{levelStep} to next</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Missions Completed</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {doneMissionsCount}/{allMissions.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">{roadmapPct}% roadmap</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Achievements</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {unlockedAchievements.length}/{CAREER_ACHIEVEMENTS.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{store.data.projects.length} projects documented</p>
        </Card>
      </div>

      <TabsBar<CareerTab>
        ariaLabel="Career Quest sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setFormError(null);
        }}
        tabs={[
          { id: "roadmap", label: "Missions Roadmap", count: allMissions.length },
          { id: "projects", label: "Project Docs", count: store.data.projects.length },
          { id: "milestones", label: "Milestones", count: store.data.milestones.length },
          { id: "achievements", label: "Achievements", count: unlockedAchievements.length },
        ]}
      />

      {tab === "roadmap" && (
        <div className="space-y-4">
          {/* 11-Domain Progress Grid */}
          <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {CAREER_DOMAINS.map((dom) => {
              const domMissions = allMissions.filter((m) => m.domainId === dom.id);
              const domDone = domMissions.filter((m) => completedSet.has(m.id)).length;
              const pct = Math.round((domDone / Math.max(1, domMissions.length)) * 100);
              const selected = domainFilter === dom.id;
              return (
                <button
                  key={dom.id}
                  type="button"
                  onClick={() => setDomainFilter(selected ? "all" : dom.id)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition-all cursor-pointer",
                    selected
                      ? "border-accent/50 bg-accent-soft/60"
                      : "border-border bg-card hover:border-border-strong"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] text-muted-subtle">
                    <span className="font-mono">{String(dom.order).padStart(2, "0")}</span>
                    <span>{dom.stage}</span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-foreground">{dom.shortTitle}</p>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-[10px] text-muted-subtle tabular-nums">{domDone}/{domMissions.length} missions</p>
                </button>
              );
            })}
          </div>

          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-accent" />
                  {domainFilter === "all"
                    ? "All Roadmap Missions"
                    : CAREER_DOMAINS.find((d) => d.id === domainFilter)?.title}
                </CardTitle>
                <CardDescription>
                  {domainFilter === "all"
                    ? "Click any track above to filter, or add your own custom mission."
                    : CAREER_DOMAINS.find((d) => d.id === domainFilter)?.description}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Filter missions by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | "open" | "done")} className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground">
                  <option value="all">All</option>
                  <option value="open">Remaining</option>
                  <option value="done">Completed</option>
                </select>
                {domainFilter !== "all" && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setDomainFilter("all")}>Show all</Button>
                )}
                <Button type="button" size="sm" variant="secondary" onClick={() => setShowCustomForm((p) => !p)}>
                  <Plus className="h-3.5 w-3.5" /> Custom
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {showCustomForm && (
                <form onSubmit={handleAddCustomMission} className="space-y-2.5 rounded-xl border border-border-strong bg-surface p-3.5">
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    <Input placeholder="Custom mission title" value={cmTitle} onChange={(e) => setCmTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
                    <select value={cmDomain} onChange={(e) => setCmDomain(e.target.value as CareerDomainId)} className="h-9 rounded-xl border border-border bg-card px-2 text-xs text-foreground">
                      {CAREER_DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.shortTitle}</option>)}
                    </select>
                    <Input type="number" min={10} max={300} value={cmXp} onChange={(e) => setCmXp(e.target.value)} className="h-9 text-xs" placeholder="XP" />
                  </div>
                  <Input placeholder="Short description" value={cmDesc} onChange={(e) => setCmDesc(e.target.value)} className="h-9 text-xs" />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setShowCustomForm(false)}>Cancel</Button>
                    <Button type="submit" size="sm">Add mission</Button>
                  </div>
                </form>
              )}

              <ul className="space-y-2">
                {filteredMissions.map((m) => {
                  const done = completedSet.has(m.id);
                  const dom = CAREER_DOMAINS.find((d) => d.id === m.domainId);
                  const savedNote = store.data.missionNotes[m.id] ?? "";
                  const isEditingNote = openNoteId === m.id;
                  return (
                    <li key={m.id} className={cn("flex flex-col gap-2.5 rounded-xl border p-3.5 transition-colors", done ? "border-accent/30 bg-accent-soft/40" : "border-border bg-surface")}>
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleMission(m.id)}
                          aria-pressed={done}
                          aria-label={`Toggle mission ${m.title}`}
                          className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer", done ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                        >
                          {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="subtle">{dom?.shortTitle}</Badge>
                            <Badge variant={m.difficulty === "Advanced" ? "warning" : m.difficulty === "Intermediate" ? "default" : "accent"}>{m.difficulty}</Badge>
                            <span className="font-mono text-[11px] text-accent">+{m.xp} XP</span>
                            {m.isCustom && <Badge variant="default">Custom</Badge>}
                          </div>
                          <p className={cn("text-sm font-medium", done ? "line-through text-muted-subtle" : "text-foreground")}>{m.title}</p>
                          <p className="text-xs text-muted">{m.description}</p>
                          {savedNote && !isEditingNote && (
                            <p className="mt-1.5 rounded-lg border border-border/70 bg-card/60 px-2.5 py-1.5 text-xs text-foreground/90 whitespace-pre-wrap">
                              {savedNote}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label={savedNote ? `Edit note for ${m.title}` : `Add note for ${m.title}`}
                            title={savedNote ? "Edit mission note" : "Add mission note"}
                            onClick={() => {
                              if (isEditingNote) {
                                setOpenNoteId(null);
                              } else {
                                setOpenNoteId(m.id);
                                setNoteDraft(savedNote);
                              }
                            }}
                            className={cn(
                              "p-1.5 rounded-lg transition-colors cursor-pointer",
                              savedNote ? "text-accent hover:bg-accent-soft" : "text-muted-subtle hover:text-foreground"
                            )}
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                          </button>
                          {m.isCustom && (
                            <button
                              type="button"
                              aria-label="Delete custom mission"
                              onClick={() => store.update((p) => ({
                                ...p,
                                customMissions: p.customMissions.filter((x) => x.id !== m.id),
                                completedMissionIds: p.completedMissionIds.filter((id) => id !== m.id),
                                completedMissionDates: omitRecordKeys(p.completedMissionDates ?? {}, [m.id]),
                                missionNotes: omitRecordKeys(p.missionNotes, [m.id]),
                              }))}
                              className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditingNote && (
                        <div className="ml-8 space-y-2 rounded-xl border border-border-strong bg-card p-3">
                          <Textarea
                            placeholder="Write technical notes, links, register observations, or key takeaways..."
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            className="min-h-[72px] text-xs"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {savedNote ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                onClick={() => {
                                  store.update((p) => ({
                                    ...p,
                                    missionNotes: omitRecordKeys(p.missionNotes, [m.id]),
                                  }));
                                  setOpenNoteId(null);
                                  setNoteDraft("");
                                }}
                              >
                                Clear note
                              </Button>
                            ) : <span />}
                            <div className="flex gap-1.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2.5 text-xs"
                                onClick={() => setOpenNoteId(null)}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 px-3 text-xs"
                                onClick={() => {
                                  const trimmed = noteDraft.trim();
                                  store.update((p) => ({
                                    ...p,
                                    missionNotes: trimmed
                                      ? { ...p.missionNotes, [m.id]: trimmed }
                                      : omitRecordKeys(p.missionNotes, [m.id]),
                                  }));
                                  setOpenNoteId(null);
                                }}
                              >
                                Save note
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "projects" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-accent" />
              Project Documentation (+100 XP each)
            </CardTitle>
            <CardDescription>Document hardware bring-ups, Wokwi/Renode/Proteus simulations, and CAN builds.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveProject} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input placeholder="Project title" value={pTitle} onChange={(e) => setPTitle(e.target.value)} className="h-9 text-xs" required />
                <select value={pDomain} onChange={(e) => setPDomain(e.target.value as CareerDomainId)} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  {CAREER_DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.shortTitle}</option>)}
                </select>
                <select value={pStatus} onChange={(e) => setPStatus(e.target.value as CareerProjectDoc["status"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  <option value="idea">Idea</option>
                  <option value="building">Building</option>
                  <option value="simulated">Simulated</option>
                  <option value="hardware_done">Hardware Done</option>
                </select>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input placeholder="Hardware / simulator (e.g., STM32F4 / Wokwi / Renode)" value={pHw} onChange={(e) => setPHw(e.target.value)} className="h-9 text-xs" />
                <Input placeholder="Repo URL (optional)" value={pRepo} onChange={(e) => setPRepo(e.target.value)} className="h-9 text-xs" />
              </div>
              <Textarea placeholder="Summary, architecture notes, and signals tested..." value={pSummary} onChange={(e) => setPSummary(e.target.value)} className="min-h-[72px] text-xs" required />
              <Input placeholder="Key learnings (optional)" value={pLearn} onChange={(e) => setPLearn(e.target.value)} className="h-9 text-xs" />
              <div className="flex justify-end">
                <Button type="submit" size="sm">{editingPId ? "Update project" : "Document project"}</Button>
              </div>
            </form>

            {store.data.projects.length === 0 ? (
              <EmptyState icon={<Code2 className="h-4 w-4" />} title="No projects documented yet" description="Build in simulation or hardware and document your engineering decisions here." />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {store.data.projects.map((p) => (
                  <div key={p.id} className="rounded-xl border border-border bg-surface p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant={p.status === "hardware_done" || p.status === "simulated" ? "accent" : "subtle"}>{p.status.replace("_", " ")}</Badge>
                          <Badge variant="default">{p.hardwareOrSim}</Badge>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-foreground">{p.title}</p>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" aria-label="Edit project" onClick={() => { setEditingPId(p.id); setPTitle(p.title); setPDomain(p.domainId); setPStatus(p.status); setPHw(p.hardwareOrSim); setPSummary(p.summary); setPRepo(p.repoUrl ?? ""); setPLearn(p.learnings ?? ""); }} className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" aria-label="Delete project" onClick={() => store.update((prev) => ({ ...prev, projects: prev.projects.filter((x) => x.id !== p.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-muted">{p.summary}</p>
                    {p.learnings && <p className="text-xs text-accent">Learnings: {p.learnings}</p>}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "milestones" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-accent" />
              Career Milestones
            </CardTitle>
            <CardDescription>Internship goals, certifications, portfolio launches, and resume targets.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveMilestone} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Milestone title" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <Input type="date" value={msDate} onChange={(e) => setMsDate(e.target.value)} className="h-9 text-xs" />
              <Button type="submit" size="sm" className="h-9">{editingMsId ? "Update" : "Add"}</Button>
            </form>
            {store.data.milestones.length === 0 ? (
              <EmptyState icon={<Flag className="h-4 w-4" />} title="No career milestones yet" description="Add targets like completing STM32 bring-up or applying to embedded internships." />
            ) : (
              <ul className="space-y-2">
                {store.data.milestones.map((m) => (
                  <li key={m.id} className={cn("flex items-center justify-between gap-3 rounded-xl border p-3.5", m.completed ? "border-accent/30 bg-accent-soft/45" : "border-border bg-surface")}>
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => store.update((p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, completed: !x.completed, completedAt: !x.completed ? today : undefined } : x)) }))}
                        aria-label={`Toggle milestone ${m.title}`}
                        className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer", m.completed ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                      >
                        {m.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                      <div className="min-w-0">
                        <p className={cn("truncate text-sm font-medium", m.completed ? "text-foreground" : "text-muted")}>{m.title}</p>
                        {m.targetDate && <p className="text-[11px] text-muted-subtle">Target: {formatMonthDay(m.targetDate)}</p>}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit milestone" onClick={() => { setEditingMsId(m.id); setMsTitle(m.title); setMsDate(m.targetDate ?? ""); setMsNote(m.note ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete milestone" onClick={() => store.update((p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "achievements" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CAREER_ACHIEVEMENTS.map((ach) => {
            const unlocked = ach.check(completedSet, store.data.projects.length);
            return (
              <Card key={ach.id} className={cn("p-5 space-y-2", unlocked ? "border-accent/40 bg-accent-soft/40" : "opacity-75")}>
                <div className="flex items-center justify-between gap-2">
                  <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl border", unlocked ? "border-accent/40 bg-accent text-accent-foreground" : "border-border bg-surface text-muted-subtle")}>
                    {unlocked ? <Sparkles className="h-4 w-4" /> : <Award className="h-4 w-4" />}
                  </div>
                  <Badge variant={unlocked ? "accent" : "subtle"}>{unlocked ? "Unlocked" : "Locked"}</Badge>
                </div>
                <p className="text-sm font-semibold text-foreground">{ach.title}</p>
                <p className="text-xs text-muted">{ach.description}</p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
