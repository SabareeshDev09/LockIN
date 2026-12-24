import type {
  AcademicsState,
  BodyState,
  CareerState,
  EnglishState,
  ExamPrepSection,
  FinanceState,
  MindState,
  RoutinesState,
} from "@/types/modules";

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asRecord<T>(val: unknown): Record<string, T> {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, T>)
    : {};
}

// --- A. BODY ---
export function createEmptyBody(): BodyState {
  return {
    weights: [],
    walks: [],
    workouts: [],
    waterLogs: {},
    waterGoalLiters: 3.0,
    nutritionNotes: [],
    milestones: [],
    photos: [],
  };
}

export function sanitizeBody(raw: unknown): BodyState {
  const empty = createEmptyBody();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Partial<BodyState>;
  return {
    weights: asArray(r.weights),
    walks: asArray(r.walks),
    workouts: asArray(r.workouts),
    waterLogs: asRecord(r.waterLogs),
    waterGoalLiters:
      typeof r.waterGoalLiters === "number" && Number.isFinite(r.waterGoalLiters) && r.waterGoalLiters > 0
        ? r.waterGoalLiters
        : 3.0,
    nutritionNotes: asArray(r.nutritionNotes),
    milestones: asArray(r.milestones),
    photos: asArray(r.photos),
  };
}

// --- B. MIND ---
export function createEmptyMind(): MindState {
  return {
    habits: [],
    habitLogs: {},
    focusLogs: [],
    distractions: [],
    journals: [],
    moods: [],
  };
}

export function sanitizeMind(raw: unknown): MindState {
  const empty = createEmptyMind();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Partial<MindState>;
  return {
    habits: asArray(r.habits),
    habitLogs: asRecord(r.habitLogs),
    focusLogs: asArray(r.focusLogs),
    distractions: asArray(r.distractions),
    journals: asArray(r.journals),
    moods: asArray(r.moods),
  };
}

// --- C. ACADEMICS ---
export function createEmptyAcademics(): AcademicsState {
  return {
    semesters: [
      { id: "sem_4", name: "Semester 4", yearLabel: "Second Year", active: true },
    ],
    subjects: [],
    assignments: [],
    exams: [],
    revisions: [],
  };
}

export function sanitizeAcademics(raw: unknown): AcademicsState {
  const empty = createEmptyAcademics();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Partial<AcademicsState>;
  const semesters = asArray<AcademicsState["semesters"][number]>(r.semesters);
  return {
    semesters: semesters.length > 0 ? semesters : empty.semesters,
    subjects: asArray(r.subjects),
    assignments: asArray(r.assignments),
    exams: asArray(r.exams),
    revisions: asArray(r.revisions),
  };
}

// --- D. CAREER QUEST ---
export function createEmptyCareer(): CareerState {
  return {
    completedMissionIds: [],
    completedMissionDates: {},
    missionNotes: {},
    customMissions: [],
    projects: [],
    milestones: [],
  };
}

export function sanitizeCareer(raw: unknown): CareerState {
  const empty = createEmptyCareer();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Partial<CareerState>;
  return {
    completedMissionIds: asArray(r.completedMissionIds),
    completedMissionDates: asRecord(r.completedMissionDates),
    missionNotes: asRecord(r.missionNotes),
    customMissions: asArray(r.customMissions),
    projects: asArray(r.projects),
    milestones: asArray(r.milestones),
  };
}

// --- E. ENGLISH LAB ---
export const DEFAULT_EXAM_PREP: ReadonlyArray<ExamPrepSection> = [
  { id: "ielts_l", exam: "IELTS", skill: "Listening", currentScore: "—", targetScore: "7.5", progressPercent: 0 },
  { id: "ielts_r", exam: "IELTS", skill: "Reading", currentScore: "—", targetScore: "7.5", progressPercent: 0 },
  { id: "ielts_w", exam: "IELTS", skill: "Writing", currentScore: "—", targetScore: "7.0", progressPercent: 0 },
  { id: "ielts_s", exam: "IELTS", skill: "Speaking", currentScore: "—", targetScore: "7.5", progressPercent: 0 },
  { id: "toefl_l", exam: "TOEFL", skill: "Listening", currentScore: "—", targetScore: "26", progressPercent: 0 },
  { id: "toefl_r", exam: "TOEFL", skill: "Reading", currentScore: "—", targetScore: "26", progressPercent: 0 },
  { id: "toefl_w", exam: "TOEFL", skill: "Writing", currentScore: "—", targetScore: "25", progressPercent: 0 },
  { id: "toefl_s", exam: "TOEFL", skill: "Speaking", currentScore: "—", targetScore: "25", progressPercent: 0 },
];

export function createEmptyEnglish(): EnglishState {
  return {
    speaking: [],
    vocab: [],
    grammar: [],
    reading: [],
    writing: [],
    examPrep: [...DEFAULT_EXAM_PREP],
    weeklyChallengeGoal:
      "Explain a technical concept (like CAN bus or pointers) clearly for 2 minutes without filler words.",
  };
}

export function sanitizeEnglish(raw: unknown): EnglishState {
  const empty = createEmptyEnglish();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Partial<EnglishState>;
  const examPrep = asArray<ExamPrepSection>(r.examPrep);
  return {
    speaking: asArray(r.speaking),
    vocab: asArray(r.vocab),
    grammar: asArray(r.grammar),
    reading: asArray(r.reading),
    writing: asArray(r.writing),
    examPrep: examPrep.length > 0 ? examPrep : empty.examPrep,
    weeklyChallengeGoal:
      typeof r.weeklyChallengeGoal === "string" && r.weeklyChallengeGoal.trim()
        ? r.weeklyChallengeGoal
        : empty.weeklyChallengeGoal,
  };
}

// --- F. FINANCE ---
export function createEmptyFinance(): FinanceState {
  return {
    transactions: [],
    savingsGoals: [],
    budgets: [],
    milestones: [],
  };
}

export function sanitizeFinance(raw: unknown): FinanceState {
  const empty = createEmptyFinance();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Partial<FinanceState>;
  return {
    transactions: asArray(r.transactions),
    savingsGoals: asArray(r.savingsGoals),
    budgets: asArray(r.budgets),
    milestones: asArray(r.milestones),
  };
}

// --- G. ROUTINES & GROWTH ---
export function createEmptyRoutines(): RoutinesState {
  return {
    steps: [],
    completionLogs: {},
    weeklyReviews: [],
    principles: [],
  };
}

export function sanitizeRoutines(raw: unknown): RoutinesState {
  const empty = createEmptyRoutines();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Partial<RoutinesState>;
  return {
    steps: asArray(r.steps),
    completionLogs: asRecord(r.completionLogs),
    weeklyReviews: asArray(r.weeklyReviews),
    principles: asArray(r.principles),
  };
}
