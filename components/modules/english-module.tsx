"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  BookOpen,
  Check,
  Award,
  Mic,
  PenTool,
  Pencil,
  SpellCheck,
  Star,
  Trash2,
  Languages,
} from "lucide-react";
import { useModuleStore } from "@/hooks/use-module-store";
import { formatMonthDay, getTodayKey } from "@/lib/date";
import { uid } from "@/lib/services/storage-adapter";
import { createEmptyEnglish, sanitizeEnglish } from "@/lib/services/module-schemas";
import type {
  EnglishState,
  ExamPrepSection,
  GrammarLog,
  ReadingLog,
  SpeakingSession,
  VocabItem,
  WritingLog,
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

type EngTab = "speaking" | "vocab" | "grammar" | "reading" | "writing" | "exams";

export function EnglishModule() {
  const store = useModuleStore<EnglishState>("english", createEmptyEnglish, sanitizeEnglish);
  const today = getTodayKey();

  const [tab, setTab] = useState<EngTab>("speaking");
  const [formError, setFormError] = useState<string | null>(null);

  // Speaking
  const [spTopic, setSpTopic] = useState("");
  const [spDate, setSpDate] = useState(today);
  const [spMin, setSpMin] = useState("5");
  const [spRating, setSpRating] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [spNotes, setSpNotes] = useState("");
  const [spChallenge, setSpChallenge] = useState(false);
  const [editingSpId, setEditingSpId] = useState<string | null>(null);

  // Vocab
  const [vWord, setVWord] = useState("");
  const [vMeaning, setVMeaning] = useState("");
  const [vEx, setVEx] = useState("");
  const [vMastery, setVMastery] = useState<VocabItem["mastery"]>("learning");
  const [vSearch, setVSearch] = useState("");
  const [vFilter, setVFilter] = useState("all");
  const [editingVId, setEditingVId] = useState<string | null>(null);

  // Grammar
  const [gTopic, setGTopic] = useState("");
  const [gScore, setGScore] = useState("");
  const [gNotes, setGNotes] = useState("");
  const [gStatus, setGStatus] = useState<GrammarLog["status"]>("practicing");
  const [editingGId, setEditingGId] = useState<string | null>(null);

  // Reading
  const [rTitle, setRTitle] = useState("");
  const [rType, setRType] = useState<ReadingLog["type"]>("article");
  const [rMin, setRMin] = useState("20");
  const [rTake, setRTake] = useState("");
  const [rFilter, setRFilter] = useState("all");
  const [editingRId, setEditingRId] = useState<string | null>(null);

  // Writing
  const [wrTitle, setWrTitle] = useState("");
  const [wrPrompt, setWrPrompt] = useState("");
  const [wrContent, setWrContent] = useState("");
  const [editingWrId, setEditingWrId] = useState<string | null>(null);

  const filteredVocab = useMemo(() => {
    const q = vSearch.trim().toLowerCase();
    return store.data.vocab.filter(
      (v) =>
        (vFilter === "all" || v.mastery === vFilter) &&
        (!q || v.word.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q))
    );
  }, [store.data.vocab, vSearch, vFilter]);

  const filteredReading = useMemo(
    () =>
      store.data.reading
        .filter((r) => rFilter === "all" || r.type === rFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.data.reading, rFilter]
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

  const handleSaveSpeaking = (e: FormEvent) => {
    e.preventDefault();
    if (!spTopic.trim()) {
      setFormError("Enter a speaking topic.");
      return;
    }
    const item: SpeakingSession = {
      id: editingSpId ?? uid("spk"),
      date: spDate,
      topic: spTopic.trim(),
      durationMin: Math.max(1, Math.round(Number(spMin) || 5)),
      selfRating: spRating,
      notes: spNotes.trim() || undefined,
      isWeeklyChallenge: spChallenge,
    };
    store.update((p) => ({
      ...p,
      speaking: editingSpId
        ? p.speaking.map((x) => (x.id === editingSpId ? item : x))
        : [item, ...p.speaking],
    }));
    setSpTopic("");
    setSpNotes("");
    setSpChallenge(false);
    setEditingSpId(null);
    setFormError(null);
  };

  const handleSaveVocab = (e: FormEvent) => {
    e.preventDefault();
    if (!vWord.trim() || !vMeaning.trim()) {
      setFormError("Enter both the word and its meaning.");
      return;
    }
    const item: VocabItem = {
      id: editingVId ?? uid("voc"),
      word: vWord.trim(),
      meaning: vMeaning.trim(),
      example: vEx.trim(),
      mastery: vMastery,
      addedDate: today,
    };
    store.update((p) => ({
      ...p,
      vocab: editingVId
        ? p.vocab.map((x) => (x.id === editingVId ? item : x))
        : [item, ...p.vocab],
    }));
    setVWord("");
    setVMeaning("");
    setVEx("");
    setEditingVId(null);
    setFormError(null);
  };

  const handleSaveGrammar = (e: FormEvent) => {
    e.preventDefault();
    if (!gTopic.trim()) {
      setFormError("Enter a grammar topic.");
      return;
    }
    const item: GrammarLog = {
      id: editingGId ?? uid("grm"),
      date: today,
      topic: gTopic.trim(),
      scoreText: gScore.trim() || undefined,
      notes: gNotes.trim() || undefined,
      status: gStatus,
    };
    store.update((p) => ({
      ...p,
      grammar: editingGId
        ? p.grammar.map((x) => (x.id === editingGId ? item : x))
        : [item, ...p.grammar],
    }));
    setGTopic("");
    setGScore("");
    setGNotes("");
    setEditingGId(null);
    setFormError(null);
  };

  const handleSaveReading = (e: FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim()) {
      setFormError("Enter what you read.");
      return;
    }
    const item: ReadingLog = {
      id: editingRId ?? uid("rd"),
      date: today,
      title: rTitle.trim(),
      type: rType,
      minutes: Math.max(1, Math.round(Number(rMin) || 15)),
      takeaway: rTake.trim() || undefined,
    };
    store.update((p) => ({
      ...p,
      reading: editingRId
        ? p.reading.map((x) => (x.id === editingRId ? item : x))
        : [item, ...p.reading],
    }));
    setRTitle("");
    setRTake("");
    setEditingRId(null);
    setFormError(null);
  };

  const handleSaveWriting = (e: FormEvent) => {
    e.preventDefault();
    if (!wrContent.trim()) {
      setFormError("Write your practice text first.");
      return;
    }
    const wordCount = wrContent.trim().split(/\s+/).filter(Boolean).length;
    const item: WritingLog = {
      id: editingWrId ?? uid("wr"),
      date: today,
      title: wrTitle.trim() || `Writing · ${formatMonthDay(today)}`,
      prompt: wrPrompt.trim() || undefined,
      wordCount,
      content: wrContent.trim(),
    };
    store.update((p) => ({
      ...p,
      writing: editingWrId
        ? p.writing.map((x) => (x.id === editingWrId ? item : x))
        : [item, ...p.writing],
    }));
    setWrTitle("");
    setWrPrompt("");
    setWrContent("");
    setEditingWrId(null);
    setFormError(null);
  };

  const updateExamSection = (id: string, patch: Partial<ExamPrepSection>) => {
    store.update((p) => ({
      ...p,
      examPrep: p.examPrep.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)),
    }));
  };

  const liveWordCount = wrContent.trim() ? wrContent.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon="message-square-text"
        badgeText="E · ENGLISH LAB"
        title="English Lab"
        description="Build clear spoken and written English for engineering interviews, presentations, IELTS, and TOEFL."
        source={store.source}
        error={store.error ?? formError}
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Speaking Minutes</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.speaking.reduce((s, x) => s + x.durationMin, 0)} min
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{store.data.speaking.length} sessions</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Vocabulary Saved</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">{store.data.vocab.length}</p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">
            {store.data.vocab.filter((v) => v.mastery === "mastered").length} mastered
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Reading Time</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.reading.reduce((s, x) => s + x.minutes, 0)} min
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{store.data.reading.length} entries</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Words Written</p>
          <p className="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
            {store.data.writing.reduce((s, x) => s + x.wordCount, 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-subtle">{store.data.writing.length} pieces</p>
        </Card>
      </div>

      <TabsBar<EngTab>
        ariaLabel="English Lab sections"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setFormError(null);
        }}
        tabs={[
          { id: "speaking", label: "Speaking & Challenge", count: store.data.speaking.length },
          { id: "vocab", label: "Vocabulary", count: store.data.vocab.length },
          { id: "grammar", label: "Grammar", count: store.data.grammar.length },
          { id: "reading", label: "Reading", count: store.data.reading.length },
          { id: "writing", label: "Writing", count: store.data.writing.length },
          { id: "exams", label: "IELTS / TOEFL" },
        ]}
      />

      {tab === "speaking" && (
        <div className="space-y-4">
          <Card className="border-accent/25 bg-accent-soft/35 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="accent">Weekly Speaking Challenge</Badge>
              <span className="text-[11px] text-muted-subtle tabular-nums">
                {store.data.speaking.filter((s) => s.isWeeklyChallenge).length} attempts logged
              </span>
            </div>
            <Input
              value={store.data.weeklyChallengeGoal}
              onChange={(e) => store.update((p) => ({ ...p, weeklyChallengeGoal: e.target.value }))}
              aria-label="Weekly speaking challenge prompt"
              className="bg-surface/80 text-xs"
            />
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-accent" />
                Speaking Practice Tracker
              </CardTitle>
              <CardDescription>Log daily voice drills, presentations, and filler-word notes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSaveSpeaking} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <Input placeholder="Topic spoken about" value={spTopic} onChange={(e) => setSpTopic(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
                  <Input type="date" max={today} value={spDate} onChange={(e) => setSpDate(e.target.value)} className="h-9 text-xs" />
                  <Input type="number" min={1} value={spMin} onChange={(e) => setSpMin(e.target.value)} className="h-9 text-xs" placeholder="Minutes" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-muted">
                    <span>Clarity:</span>
                    {([1, 2, 3, 4, 5] as const).map((r) => (
                      <button key={r} type="button" onClick={() => setSpRating(r)} className={cn("h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer", spRating >= r ? "border-accent/40 bg-accent-soft text-accent" : "border-border bg-card text-muted-subtle")}>
                        <Star className={cn("h-3 w-3", spRating >= r && "fill-current")} />
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
                    <input type="checkbox" checked={spChallenge} onChange={(e) => setSpChallenge(e.target.checked)} className="accent-[#A3FF65]" />
                    Weekly challenge
                  </label>
                </div>
                <Input placeholder="Notes on pacing, pronunciation, or filler words" value={spNotes} onChange={(e) => setSpNotes(e.target.value)} className="h-9 text-xs" />
                <div className="flex justify-end">
                  <Button type="submit" size="sm">{editingSpId ? "Update" : "Log speaking"}</Button>
                </div>
              </form>

              {store.data.speaking.length === 0 ? (
                <EmptyState icon={<Mic className="h-4 w-4" />} title="No speaking sessions yet" description="Record a 2–5 minute daily speaking drill and log it honestly here." />
              ) : (
                <ul className="space-y-2">
                  {[...store.data.speaking].sort((a, b) => b.date.localeCompare(a.date)).map((s) => (
                    <li key={s.id} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-medium text-foreground">{s.topic}</p>
                          {s.isWeeklyChallenge && <Badge variant="accent">Weekly Challenge</Badge>}
                        </div>
                        <p className="text-xs text-muted-subtle tabular-nums">{formatMonthDay(s.date)} · {s.durationMin} min · {s.selfRating}/5 clarity</p>
                        {s.notes && <p className="text-xs text-muted">{s.notes}</p>}
                      </div>
                      <div className="flex gap-1">
                        <button type="button" aria-label="Edit speaking" onClick={() => { setEditingSpId(s.id); setSpTopic(s.topic); setSpDate(s.date); setSpMin(String(s.durationMin)); setSpRating(s.selfRating); setSpNotes(s.notes ?? ""); setSpChallenge(Boolean(s.isWeeklyChallenge)); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" aria-label="Delete speaking" onClick={() => store.update((p) => ({ ...p, speaking: p.speaking.filter((x) => x.id !== s.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "vocab" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-accent" />
                Vocabulary Notebook
              </CardTitle>
              <CardDescription>Save practical words with your own example sentences.</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Input placeholder="Search..." value={vSearch} onChange={(e) => setVSearch(e.target.value)} className="h-9 flex-1 min-w-[140px] sm:w-36 sm:flex-none text-xs" />
              <select aria-label="Filter vocabulary mastery" value={vFilter} onChange={(e) => setVFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground">
                <option value="all">All</option>
                <option value="learning">Learning</option>
                <option value="reviewing">Reviewing</option>
                <option value="mastered">Mastered</option>
              </select>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveVocab} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input placeholder="Word / phrase" value={vWord} onChange={(e) => setVWord(e.target.value)} className="h-9 text-xs" required />
                <Input placeholder="Clear meaning" value={vMeaning} onChange={(e) => setVMeaning(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Input placeholder="Your example sentence" value={vEx} onChange={(e) => setVEx(e.target.value)} className="h-9 text-xs sm:col-span-2" />
                <select value={vMastery} onChange={(e) => setVMastery(e.target.value as VocabItem["mastery"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  <option value="learning">Learning</option>
                  <option value="reviewing">Reviewing</option>
                  <option value="mastered">Mastered</option>
                </select>
                <Button type="submit" size="sm" className="h-9">{editingVId ? "Update" : "Save word"}</Button>
              </div>
            </form>

            {filteredVocab.length === 0 ? (
              <EmptyState icon={<Languages className="h-4 w-4" />} title="No vocabulary entries match" description="Capture useful words from reading, lectures, or technical docs." />
            ) : (
              <ul className="space-y-2">
                {filteredVocab.map((v) => (
                  <li key={v.id} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">{v.word}</p>
                        <Badge variant={v.mastery === "mastered" ? "accent" : v.mastery === "reviewing" ? "warning" : "subtle"}>{v.mastery}</Badge>
                      </div>
                      <p className="text-xs text-muted">{v.meaning}</p>
                      {v.example && <p className="text-xs italic text-muted-subtle">&ldquo;{v.example}&rdquo;</p>}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit word" onClick={() => { setEditingVId(v.id); setVWord(v.word); setVMeaning(v.meaning); setVEx(v.example); setVMastery(v.mastery); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete word" onClick={() => store.update((p) => ({ ...p, vocab: p.vocab.filter((x) => x.id !== v.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "grammar" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SpellCheck className="h-4 w-4 text-accent" />
              Grammar Practice
            </CardTitle>
            <CardDescription>Track weak grammar rules until they become automatic.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveGrammar} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-surface p-3.5 items-end">
              <Input placeholder="Topic (e.g., Conditionals, Articles)" value={gTopic} onChange={(e) => setGTopic(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
              <Input placeholder="Score (e.g., 8/10)" value={gScore} onChange={(e) => setGScore(e.target.value)} className="h-9 text-xs" />
              <Button type="submit" size="sm" className="h-9">{editingGId ? "Update" : "Log drill"}</Button>
            </form>
            {store.data.grammar.length === 0 ? (
              <EmptyState icon={<SpellCheck className="h-4 w-4" />} title="No grammar drills logged" description="Add tenses, prepositions, or sentence structure rules you practice." />
            ) : (
              <ul className="space-y-2">
                {store.data.grammar.map((g) => (
                  <li key={g.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => store.update((p) => ({ ...p, grammar: p.grammar.map((x) => (x.id === g.id ? { ...x, status: x.status === "confident" ? "practicing" : "confident" } : x)) }))}
                        aria-label={`Toggle ${g.topic}`}
                        className={cn("flex h-5 w-5 items-center justify-center rounded-md border cursor-pointer", g.status === "confident" ? "border-accent bg-accent text-accent-foreground" : "border-border-strong bg-card")}
                      >
                        {g.status === "confident" && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                      <div>
                        <p className="text-sm font-medium text-foreground">{g.topic}</p>
                        <p className="text-[11px] text-muted-subtle">{formatMonthDay(g.date)}{g.scoreText ? ` · ${g.scoreText}` : ""} · {g.status}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit grammar" onClick={() => { setEditingGId(g.id); setGTopic(g.topic); setGScore(g.scoreText ?? ""); setGNotes(g.notes ?? ""); setGStatus(g.status); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete grammar" onClick={() => store.update((p) => ({ ...p, grammar: p.grammar.filter((x) => x.id !== g.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "reading" && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-accent" />
                Reading Tracker
              </CardTitle>
              <CardDescription>Articles, books, essays, and embedded documentation.</CardDescription>
            </div>
            <select aria-label="Filter reading type" value={rFilter} onChange={(e) => setRFilter(e.target.value)} className="h-9 rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground">
              <option value="all">All types</option>
              <option value="article">Article</option>
              <option value="book">Book</option>
              <option value="documentation">Documentation</option>
              <option value="essay">Essay</option>
            </select>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveReading} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Input placeholder="Title" value={rTitle} onChange={(e) => setRTitle(e.target.value)} className="h-9 text-xs sm:col-span-2" required />
                <select value={rType} onChange={(e) => setRType(e.target.value as ReadingLog["type"])} className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground">
                  <option value="article">Article</option>
                  <option value="book">Book</option>
                  <option value="documentation">Documentation</option>
                  <option value="essay">Essay</option>
                </select>
                <Input type="number" min={1} value={rMin} onChange={(e) => setRMin(e.target.value)} className="h-9 text-xs" placeholder="Minutes" />
              </div>
              <div className="flex gap-2">
                <Input placeholder="Key takeaway (optional)" value={rTake} onChange={(e) => setRTake(e.target.value)} className="h-9 text-xs" />
                <Button type="submit" size="sm" className="h-9">{editingRId ? "Update" : "Log"}</Button>
              </div>
            </form>
            {filteredReading.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-4 w-4" />} title="No reading entries yet" description="Log technical docs, essays, or book chapters you read in English." />
            ) : (
              <ul className="space-y-2">
                {filteredReading.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{r.title}</p>
                        <Badge variant="subtle">{r.type}</Badge>
                      </div>
                      <p className="text-[11px] text-muted-subtle tabular-nums">{formatMonthDay(r.date)} · {r.minutes} min</p>
                      {r.takeaway && <p className="text-xs text-muted">{r.takeaway}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Edit reading" onClick={() => { setEditingRId(r.id); setRTitle(r.title); setRType(r.type); setRMin(String(r.minutes)); setRTake(r.takeaway ?? ""); }} className="p-2 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label="Delete reading" onClick={() => store.update((p) => ({ ...p, reading: p.reading.filter((x) => x.id !== r.id) }))} className="p-2 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "writing" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PenTool className="h-4 w-4 text-accent" />
              Writing Practice
            </CardTitle>
            <CardDescription>Practice essays, summaries, emails, and technical explanations with live word count.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveWriting} className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input placeholder="Title" value={wrTitle} onChange={(e) => setWrTitle(e.target.value)} className="h-9 text-xs" />
                <Input placeholder="Prompt (optional)" value={wrPrompt} onChange={(e) => setWrPrompt(e.target.value)} className="h-9 text-xs" />
              </div>
              <Textarea placeholder="Draft your response clearly..." value={wrContent} onChange={(e) => setWrContent(e.target.value)} className="min-h-[120px] text-sm" required />
              <div className="flex items-center justify-between text-xs text-muted-subtle">
                <span className="tabular-nums">{liveWordCount} words</span>
                <Button type="submit" size="sm">{editingWrId ? "Update piece" : "Save writing"}</Button>
              </div>
            </form>
            {store.data.writing.length === 0 ? (
              <EmptyState icon={<PenTool className="h-4 w-4" />} title="No writing pieces yet" description="Short daily paragraphs sharpen thinking fast." />
            ) : (
              <ul className="space-y-2.5">
                {store.data.writing.map((w) => (
                  <li key={w.id} className="rounded-xl border border-border bg-surface p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{w.title}</p>
                        <p className="text-[11px] text-muted-subtle tabular-nums">{formatMonthDay(w.date)} · {w.wordCount} words</p>
                      </div>
                      <div className="flex gap-1">
                        <button type="button" aria-label="Edit writing" onClick={() => { setEditingWrId(w.id); setWrTitle(w.title); setWrPrompt(w.prompt ?? ""); setWrContent(w.content); }} className="p-1.5 text-muted-subtle hover:text-foreground cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" aria-label="Delete writing" onClick={() => store.update((p) => ({ ...p, writing: p.writing.filter((x) => x.id !== w.id) }))} className="p-1.5 text-muted-subtle hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                    <p className="text-sm text-foreground/90 whitespace-pre-wrap">{w.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "exams" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {(["IELTS", "TOEFL"] as const).map((exam) => (
            <Card key={exam}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-accent" />
                  {exam} Preparation
                </CardTitle>
                <CardDescription>Edit your current mock score, target, and section readiness.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {store.data.examPrep
                  .filter((s) => s.exam === exam)
                  .map((sec) => (
                    <div key={sec.id} className="rounded-xl border border-border bg-surface p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-foreground">{sec.skill}</p>
                        <span className="font-mono text-xs text-accent tabular-nums">{sec.progressPercent}%</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
                        <div className="space-y-1">
                          <span className="text-[10px] text-muted-subtle">Current</span>
                          <Input value={sec.currentScore} onChange={(e) => updateExamSection(sec.id, { currentScore: e.target.value })} className="h-8 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-muted-subtle">Target</span>
                          <Input value={sec.targetScore} onChange={(e) => updateExamSection(sec.id, { targetScore: e.target.value })} className="h-8 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-muted-subtle">Ready %</span>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={sec.progressPercent}
                            onChange={(e) =>
                              updateExamSection(sec.id, {
                                progressPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                              })
                            }
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-card-elevated">
                        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${sec.progressPercent}%` }} />
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
