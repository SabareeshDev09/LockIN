"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  BookMarked,
  Calculator,
  CalendarClock,
  Check,
  FileText,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useModuleStore } from "@/hooks/use-module-store";
import { formatMonthDay, getTodayKey } from "@/lib/date";
import { uid } from "@/lib/services/storage-adapter";
import { createEmptyAcademics, sanitizeAcademics } from "@/lib/services/module-schemas";
import type {
  AcademicsState,
  AssignmentItem,
  ExamItem,
  GradeLetter,
  RevisionItem,
  SemesterItem,
  SubjectItem,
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

type AcadTab = "subjects" | "assignments" | "exams" | "revision" | "cgpa";

const GRADE_POINTS: Record<GradeLetter, number> = {
  O: 10,
  "A+": 9,
  A: 8,
  "B+": 7,
  B: 6,
  C: 5,
  RA: 0,
};

const GRADE_OPTIONS: ReadonlyArray<GradeLetter> = ["O", "A+", "A", "B+", "B", "C", "RA"];

function computeGpa(subjects: SubjectItem[]): { gpa: number | null; credits: number } {
  const graded = subjects.filter((s) => s.grade && s.credits > 0);
  if (graded.length === 0) return { gpa: null, credits: 0 };
  const totalCredits = graded.reduce((sum, s) => sum + s.credits, 0);
  const weighted = graded.reduce((sum, s) => sum + s.credits * GRADE_POINTS[s.grade!], 0);
  return {
    gpa: Number((weighted / totalCredits).toFixed(2)),
    credits: totalCredits,
  };
}

export function AcademicsModule() {
  const store = useModuleStore<AcademicsState>("academics", createEmptyAcademics, sanitizeAcademics);
  const today = getTodayKey();

  const [tab, setTab] = useState<AcadTab>("subjects");
  const [activeSemId, setActiveSemId] = useState<string>("sem_4");
  const [formError, setFormError] = useState<string | null>(null);

  // Semester form
  const [newSemName, setNewSemName] = useState("");
  const [newSemYear, setNewSemYear] = useState("");

  // Subject form
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [subCredits, setSubCredits] = useState("4");
  const [subInt, setSubInt] = useState("0");
  const [subIntMax, setSubIntMax] = useState("60");
  const [subExt, setSubExt] = useState("0");
  const [subExtMax, setSubExtMax] = useState("40");
  const [subProg, setSubProg] = useState("0");
  const [subGrade, setSubGrade] = useState<GradeLetter | "">("");
  const [editingSubId, setEditingSubId] = useState<string | null>(null);

  // Assignment form
  const [asTitle, setAsTitle] = useState("");
  const [asDue, setAsDue] = useState(today);
  const [asPrio, setAsPrio] = useState<AssignmentItem["priority"]>("high");
  const [asStatus, setAsStatus] = useState<AssignmentItem["status"]>("pending");
  const [asNotes, setAsNotes] = useState("");
  const [asFilter, setAsFilter] = useState("all");
  const [editingAsId, setEditingAsId] = useState<string | null>(null);

  // Exam form
  const [exSub, setExSub] = useState("");
  const [exType, setExType] = useState<ExamItem["type"]>("CT1");
  const [exDate, setExDate] = useState(today);
  const [exTime, setExTime] = useState("");
  const [exVenue, setExVenue] = useState("");
  const [exSyllabus, setExSyllabus] = useState("");
  const [editingExId, setEditingExId] = useState<string | null>(null);

  // Revision form
  const [revSub, setRevSub] = useState("");
  const [revTopic, setRevTopic] = useState("");
  const [revConf, setRevConf] = useState<RevisionItem["confidence"]>("low");
  const [revDate, setRevDate] = useState("");
  const [revFilter, setRevFilter] = useState("all");
  const [editingRevId, setEditingRevId] = useState<string | null>(null);

  const selectedSem =
    store.data.semesters.find((s) => s.id === activeSemId) ?? store.data.semesters[0];
  const semId = selectedSem?.id ?? "sem_4";

  const semSubjects = useMemo(
    () => store.data.subjects.filter((s) => s.semesterId === semId),
    [store.data.subjects, semId]
  );

  const semAssignments = useMemo(
    () =>
      store.data.assignments
        .filter((a) => a.semesterId === semId && (asFilter === "all" || a.status === asFilter))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [store.data.assignments, semId, asFilter]
  );

  const semExams = useMemo(
    () =>
      store.data.exams
        .filter((e) => e.semesterId === semId)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [store.data.exams, semId]
  );

  const semRevisions = useMemo(
    () =>
      store.data.revisions.filter(
        (r) =>
          r.semesterId === semId &&
          (revFilter === "all" ||
            (revFilter === "done" ? r.done : !r.done && r.confidence === revFilter))
      ),
    [store.data.revisions, semId, revFilter]
  );

  const sgpa = useMemo(() => computeGpa(semSubjects), [semSubjects]);
  const cgpa = useMemo(() => computeGpa(store.data.subjects), [store.data.subjects]);

  if (store.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const handleAddSemester = (e: FormEvent) => {
    e.preventDefault();
    if (!newSemName.trim()) return;
    const item: SemesterItem = {
      id: uid("sem"),
      name: newSemName.trim(),
      yearLabel: newSemYear.trim() || "B.Tech CSE AI & ML",
      active: false,
    };
    store.update((p) => ({ ...p, semesters: [...p.semesters, item] }));
    setActiveSemId(item.id);
    setNewSemName("");
    setNewSemYear("");
  };

  const handleDeleteSemester = (id: string) => {
    if (store.data.semesters.length <= 1) {
      setFormError("At least one semester is required.");
      return;
    }
    const remaining = store.data.semesters.filter((s) => s.id !== id);
    store.update((p) => ({
      ...p,
      semesters: remaining,
      subjects: p.subjects.filter((x) => x.semesterId !== id),
      assignments: p.assignments.filter((x) => x.semesterId !== id),
      exams: p.exams.filter((x) => x.semesterId !== id),
      revisions: p.revisions.filter((x) => x.semesterId !== id),
    }));
    if (activeSemId === id && remaining[0]) setActiveSemId(remaining[0].id);
  };

  const handleSaveSubject = (e: FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) {
      setFormError("Enter a subject name.");
      return;
    }
    const item: SubjectItem = {
      id: editingSubId ?? uid("sub"),
      semesterId: semId,
      code: subCode.trim().toUpperCase(),
      name: subName.trim(),
      credits: Math.max(1, Math.min(10, Number(subCredits) || 3)),
      internalMarks: Math.max(0, Number(subInt) || 0),
      internalMax: Math.max(1, Number(subIntMax) || 60),
      externalMarks: Math.max(0, Number(subExt) || 0),
      externalMax: Math.max(1, Number(subExtMax) || 40),
      progressPercent: Math.max(0, Math.min(100, Number(subProg) || 0)),
      grade: subGrade || undefined,
    };
    store.update((p) => ({
      ...p,
      subjects: editingSubId
        ? p.subjects.map((x) => (x.id === editingSubId ? item : x))
        : [item, ...p.subjects],
    }));
    setSubCode("");
    setSubName("");
    setSubCredits("4");
    setSubInt("0");
    setSubExt("0");
    setSubProg("0");
    setSubGrade("");
    setEditingSubId(null);
    setFormError(null);
  };

  const handleSaveAssignment = (e: FormEvent) => {
    e.preventDefault();
    if (!asTitle.trim()) {
      setFormError("Enter an assignment title.");
      return;
    }
    const item: AssignmentItem = {
      id: editingAsId ?? uid("asg"),
      semesterId: semId,
      title: asTitle.trim(),
      dueDate: asDue,
      priority: asPrio,
      status: asStatus,
      notes: asNotes.trim() || undefined,
    };
    store.update((p) => ({
      ...p,
      assignments: editingAsId
        ? p.assignments.map((x) => (x.id === editingAsId ? item : x))
        : [item, ...p.assignments],
    }));
    setAsTitle("");
    setAsNotes("");
    setAsStatus("pending");
    setEditingAsId(null);
    setFormError(null);
  };

  const handleSaveExam = (e: FormEvent) => {
    e.preventDefault();
    if (!exSub.trim()) {
      setFormError("Enter a subject name for the exam.");
      return;
    }
    const item: ExamItem = {
      id: editingExId ?? uid("exam"),
      semesterId: semId,
      subjectName: exSub.trim(),
      type: exType,
      date: exDate,
      time: exTime.trim() || undefined,
      venue: exVenue.trim() || undefined,
      syllabus: exSyllabus.trim() || undefined,
    };
    store.update((p) => ({
      ...p,
      exams: editingExId
        ? p.exams.map((x) => (x.id === editingExId ? item : x))
        : [item, ...p.exams],
    }));
    setExSub("");
    setExTime("");
    setExVenue("");
    setExSyllabus("");
    setEditingExId(null);
    setFormError(null);
  };

  const handleSaveRevision = (e: FormEvent) => {
    e.preventDefault();
    if (!revSub.trim() || !revTopic.trim()) {
      setFormError("Enter both subject and topic.");
      return;
    }
    const item: RevisionItem = {
      id: editingRevId ?? uid("rev"),
      semesterId: semId,
      subjectName: revSub.trim(),
      topic: revTopic.trim(),
      confidence: revConf,
      targetDate: revDate || undefined,
      done: editingRevId
        ? store.data.revisions.find((r) => r.id === editingRevId)?.done ?? false
        : false,
    };
    store.update((p) => ({
      ...p,
      revisions: editingRevId
        ? p.revisions.map((x) => (x.id === editingRevId ? item : x))
        : [item, ...p.revisions],
    }));
    setRevSub("");
    setRevTopic("");
    setRevDate("");
    setEditingRevId(null);
    setFormError(null);
  };

  const pendingAssignments = store.data.assignments.filter(
    (a) => a.semesterId === semId && a.status !== "done"
  ).length;

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="graduation-cap"
        badgeText="C · ACADEMICS"
        title="Academics"
        description="SRM Ramapuram · B.Tech CSE with AI & ML — semesters, subjects, marks, deadlines, exams, CGPA calculator, and revision planner."
        source={store.source}
        error={store.error ?? formError}
      />

      {/* Semester Selector Strip */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {store.data.semesters.map((sem) => (
              <div key={sem.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveSemId(sem.id)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    semId === sem.id
                      ? "border-accent/45 bg-accent-soft text-accent"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  )}
                >
                  {sem.name}
                </button>
                {store.data.semesters.length > 1 && semId === sem.id && (
                  <button
                    type="button"
                    aria-label={`Delete ${sem.name}`}
                    onClick={() => handleDeleteSemester(sem.id)}
                    className="ml-1 p-1 text-muted-subtle hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddSemester} className="flex items-center gap-2">
            <Input
              placeholder="New sem, e.g., Sem 5"
              value={newSemName}
              onChange={(e) => setNewSemName(e.target.value)}
              className="h-8 w-36 text-xs"
            />
            <Input
              placeholder="Year label"
              value={newSemYear}
              onChange={(e) => setNewSemYear(e.target.value)}
              className="h-8 w-28 text-xs hidden sm:block"
            />
            <Button type="submit" size="sm" variant="secondary" className="h-8 px-2.5 text-xs">
              <Plus className="h-3 w-3" /> Add
            </Button>
          </form>
        </div>
      </Card>

      {/* KPIs */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Subjects ({selectedSem?.name})</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{semSubjects.length}</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">
            {semSubjects.reduce((s, x) => s + x.credits, 0)} total credits
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Pending Assignments</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{pendingAssignments}</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{semExams.length} exams scheduled</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Semester SGPA</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{sgpa.gpa ?? "—"}</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">{sgpa.credits} graded credits</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Overall CGPA</p>
          <p className="mt-1.5 text-xl font-semibold text-accent tabular-nums">{cgpa.gpa ?? "—"}</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle tabular-nums">{cgpa.credits} graded credits</p>
        </Card>
      </div>

      <TabsBar<AcadTab>
        ariaLabel="Academics sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setFormError(null);
        }}
        tabs={[
          { id: "subjects", label: "Subjects & Marks", count: semSubjects.length },
          { id: "assignments", label: "Assignments", count: store.data.assignments.filter((a) => a.semesterId === semId).length },
          { id: "exams", label: "Exam Timetable", count: semExams.length },
          { id: "revision", label: "Revision Planner", count: store.data.revisions.filter((r) => r.semesterId === semId).length },
          { id: "cgpa", label: "CGPA Calculator" },
        ]}
      />

      {tab === "subjects" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-accent" />
              Subjects, Marks & Progress
            </CardTitle>
            <CardDescription>Track internal/external marks, credits, grades, and syllabus completion.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveSubject} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Input placeholder="Code (e.g., 21CSC205J)" value={subCode} onChange={(e) => setSubCode(e.target.value)} className="h-9 text-xs" />
                <Input placeholder="Subject name" value={subName} onChange={(e) => setSubName(e.target.value)} className="h-9 text-xs sm:col-span-2 lg:col-span-2" required />
                <Input type="number" min={1} max={10} placeholder="Credits" value={subCredits} onChange={(e) => setSubCredits(e.target.value)} className="h-9 text-xs" aria-label="Credits" />
              </div>
              <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 items-end">
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-subtle">Internal</span>
                  <Input type="number" min={0} value={subInt} onChange={(e) => setSubInt(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-subtle">Int Max</span>
                  <Input type="number" min={1} value={subIntMax} onChange={(e) => setSubIntMax(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-subtle">External</span>
                  <Input type="number" min={0} value={subExt} onChange={(e) => setSubExt(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-subtle">Ext Max</span>
                  <Input type="number" min={1} value={subExtMax} onChange={(e) => setSubExtMax(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-subtle">Progress %</span>
                  <Input type="number" min={0} max={100} value={subProg} onChange={(e) => setSubProg(e.target.value)} className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-muted-subtle">Grade</span>
                  <select value={subGrade} onChange={(e) => setSubGrade(e.target.value as GradeLetter | "")} className="h-9 w-full rounded-xl border border-border bg-card px-2 text-xs text-foreground">
                    <option value="">Ungraded</option>
                    {GRADE_OPTIONS.map((g) => <option key={g} value={g}>{g} ({GRADE_POINTS[g]})</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm">{editingSubId ? "Update subject" : "Add subject"}</Button>
              </div>
            </form>

            {semSubjects.length === 0 ? (
              <EmptyState icon={<GraduationCap className="h-4 w-4" />} title={`No subjects added for ${selectedSem?.name}`} description="Add your subjects above to track marks, credits, and progress." />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {semSubjects.map((s) => (
                  <div key={s.id} className="rounded-xl border border-border bg-surface p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {s.code && <span className="font-mono text-[10px] text-accent">{s.code}</span>}
                          <Badge variant="subtle">{s.credits} cr</Badge>
                          {s.grade && <Badge variant="accent">{s.grade}</Badge>}
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-foreground">{s.name}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button type="button" aria-label="Edit subject" onClick={() => { setEditingSubId(s.id); setSubCode(s.code); setSubName(s.name); setSubCredits(String(s.credits)); setSubInt(String(s.internalMarks)); setSubIntMax(String(s.internalMax)); setSubExt(String(s.externalMarks)); setSubExtMax(String(s.externalMax)); setSubProg(String(s.progressPercent)); setSubGrade(s.grade ?? ""); }} className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" aria-label="Delete subject" onClick={() => store.update((p) => ({ ...p, subjects: p.subjects.filter((x) => x.id !== s.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted tabular-nums">
                      <span>Int: {s.internalMarks}/{s.internalMax}</span>
                      <span>Ext: {s.externalMarks}/{s.externalMax}</span>
                      <span className="text-foreground font-medium">
                        Total: {s.internalMarks + s.externalMarks}/{s.internalMax + s.externalMax}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-muted-subtle tabular-nums">
                        <span>Syllabus Progress</span>
                        <span>{s.progressPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-card-elevated">
                        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${s.progressPercent}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "assignments" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent" />
                Assignments & Deadlines
              </CardTitle>
              <CardDescription>Track submissions and lab records before deadlines sneak up.</CardDescription>
            </div>
            <select aria-label="Filter assignments" value={asFilter} onChange={(e) => setAsFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-3 text-xs text-foreground">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveAssignment} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Assignment / lab record" value={asTitle} onChange={(e) => setAsTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <Input type="date" value={asDue} onChange={(e) => setAsDue(e.target.value)} className="h-9 text-xs" required />
              <select value={asPrio} onChange={(e) => setAsPrio(e.target.value as AssignmentItem["priority"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <Button type="submit" size="sm" className="h-9">{editingAsId ? "Update" : "Add"}</Button>
            </form>

            {semAssignments.length === 0 ? (
              <EmptyState icon={<FileText className="h-4 w-4" />} title="No assignments match" description="Add deadlines above to stay ahead of submissions." />
            ) : (
              <ul className="space-y-2">
                {semAssignments.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => store.update((p) => ({ ...p, assignments: p.assignments.map((x) => (x.id === a.id ? { ...x, status: x.status === "done" ? "pending" : "done" } : x)) }))}
                        aria-label={`Toggle ${a.title}`}
                        className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer", a.status === "done" ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                      >
                        {a.status === "done" && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                      <div className="min-w-0">
                        <p className={cn("truncate text-sm font-medium", a.status === "done" ? "line-through text-muted-subtle" : "text-foreground")}>{a.title}</p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-subtle">
                          <span className="font-mono text-muted">Due {formatMonthDay(a.dueDate)}</span>
                          <Badge variant={a.priority === "high" ? "destructive" : a.priority === "medium" ? "warning" : "subtle"}>{a.priority}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit assignment" onClick={() => { setEditingAsId(a.id); setAsTitle(a.title); setAsDue(a.dueDate); setAsPrio(a.priority); setAsStatus(a.status); setAsNotes(a.notes ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete assignment" onClick={() => store.update((p) => ({ ...p, assignments: p.assignments.filter((x) => x.id !== a.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "exams" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent" />
              Exam Timetable
            </CardTitle>
            <CardDescription>Cycle tests, lab practicals, and end-semester exam dates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveExam} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Subject name" value={exSub} onChange={(e) => setExSub(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <select value={exType} onChange={(e) => setExType(e.target.value as ExamItem["type"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                <option value="CT1">CT1</option>
                <option value="CT2">CT2</option>
                <option value="CT3">CT3</option>
                <option value="Lab">Lab</option>
                <option value="End-Sem">End-Sem</option>
                <option value="Quiz">Quiz</option>
              </select>
              <Input type="date" value={exDate} onChange={(e) => setExDate(e.target.value)} className="h-9 text-xs" required />
              <Button type="submit" size="sm" className="h-9">{editingExId ? "Update" : "Add exam"}</Button>
            </form>

            {semExams.length === 0 ? (
              <EmptyState icon={<CalendarClock className="h-4 w-4" />} title="No exams scheduled" description="Add cycle tests or semester exam dates to plan revision backwards." />
            ) : (
              <ul className="space-y-2">
                {semExams.map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="accent">{ex.type}</Badge>
                        <p className="text-sm font-medium text-foreground break-words">{ex.subjectName}</p>
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-subtle">{formatMonthDay(ex.date)}{ex.time ? ` · ${ex.time}` : ""}{ex.venue ? ` · ${ex.venue}` : ""}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button type="button" aria-label="Edit exam" onClick={() => { setEditingExId(ex.id); setExSub(ex.subjectName); setExType(ex.type); setExDate(ex.date); setExTime(ex.time ?? ""); setExVenue(ex.venue ?? ""); setExSyllabus(ex.syllabus ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete exam" onClick={() => store.update((p) => ({ ...p, exams: p.exams.filter((x) => x.id !== ex.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "revision" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-accent" />
                Revision Planner
              </CardTitle>
              <CardDescription>Prioritize weak topics and check them off as confidence builds.</CardDescription>
            </div>
            <select aria-label="Filter revision items" value={revFilter} onChange={(e) => setRevFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-3 text-xs text-foreground">
              <option value="all">All topics</option>
              <option value="low">Low confidence</option>
              <option value="medium">Medium confidence</option>
              <option value="high">High confidence</option>
              <option value="done">Completed</option>
            </select>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveRevision} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Subject" value={revSub} onChange={(e) => setRevSub(e.target.value)} className="h-9 text-xs" required />
              <Input placeholder="Topic / unit" value={revTopic} onChange={(e) => setRevTopic(e.target.value)} className="h-9 text-xs sm:col-span-2 lg:col-span-2" required />
              <select value={revConf} onChange={(e) => setRevConf(e.target.value as RevisionItem["confidence"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                <option value="low">Low confidence</option>
                <option value="medium">Medium confidence</option>
                <option value="high">High confidence</option>
              </select>
              <Button type="submit" size="sm" className="h-9">{editingRevId ? "Update" : "Add"}</Button>
            </form>

            {semRevisions.length === 0 ? (
              <EmptyState icon={<BookMarked className="h-4 w-4" />} title="No revision topics yet" description="Break exams into small topics so revision stays manageable." />
            ) : (
              <ul className="space-y-2">
                {semRevisions.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          store.update((p) => ({
                            ...p,
                            revisions: p.revisions.map((x) => {
                              if (x.id !== r.id) return x;
                              if (x.done) {
                                const { completedAt: _removed, ...rest } = x;
                                void _removed;
                                return { ...rest, done: false };
                              }
                              return { ...x, done: true, completedAt: today };
                            }),
                          }))
                        }
                        aria-label={`Toggle revision ${r.topic}`}
                        className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer", r.done ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                      >
                        {r.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                      <div className="min-w-0">
                        <p className={cn("truncate text-sm font-medium", r.done ? "line-through text-muted-subtle" : "text-foreground")}>{r.topic}</p>
                        <div className="flex items-center gap-2 text-[11px] text-muted-subtle">
                          <span>{r.subjectName}</span>
                          <Badge variant={r.confidence === "low" ? "destructive" : r.confidence === "medium" ? "warning" : "accent"}>{r.confidence}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit revision" onClick={() => { setEditingRevId(r.id); setRevSub(r.subjectName); setRevTopic(r.topic); setRevConf(r.confidence); setRevDate(r.targetDate ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete revision" onClick={() => store.update((p) => ({ ...p, revisions: p.revisions.filter((x) => x.id !== r.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "cgpa" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-accent" />
              SRM 10-Point CGPA Calculator
            </CardTitle>
            <CardDescription>Computed strictly from graded subjects across all your saved semesters.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-accent/30 bg-accent-soft/50 p-5">
                <p className="text-xs text-muted">Cumulative GPA (All Semesters)</p>
                <p className="mt-1 text-3xl font-semibold text-accent tabular-nums">{cgpa.gpa ?? "—"}</p>
                <p className="mt-1 text-xs text-muted-subtle tabular-nums">{cgpa.credits} graded credits</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-5">
                <p className="text-xs text-muted">{selectedSem?.name} SGPA</p>
                <p className="mt-1 text-3xl font-semibold text-foreground tabular-nums">{sgpa.gpa ?? "—"}</p>
                <p className="mt-1 text-xs text-muted-subtle tabular-nums">{sgpa.credits} graded credits</p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs font-medium text-foreground mb-2.5">Grading Scale Reference</p>
              <div className="flex flex-wrap gap-2">
                {GRADE_OPTIONS.map((g) => (
                  <Badge key={g} variant="subtle" className="tabular-nums">
                    {g} = {GRADE_POINTS[g]}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted">Per-semester breakdown</p>
              {store.data.semesters.map((sem) => {
                const stats = computeGpa(store.data.subjects.filter((s) => s.semesterId === sem.id));
                return (
                  <div key={sem.id} className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-foreground">{sem.name}</p>
                      <p className="text-xs text-muted-subtle">{sem.yearLabel} · {stats.credits} graded credits</p>
                    </div>
                    <span className="font-mono text-base font-semibold text-foreground tabular-nums">{stats.gpa ?? "—"}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
