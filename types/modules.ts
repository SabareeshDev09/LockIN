// Shared strict types for all 6 independent LOCK IN modules

// --- A. BODY ---
export interface BodyWeightLog {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface WalkLog {
  id: string;
  date: string;
  durationMin: number;
  distanceKm: number;
  pace?: string;
  note?: string;
}

export interface WorkoutLog {
  id: string;
  date: string;
  title: string;
  type: "walking" | "strength" | "mobility" | "cardio" | "sports";
  durationMin: number;
  intensity: "light" | "moderate" | "hard";
  notes?: string;
}

export interface WaterLogEntry {
  date: string; // YYYY-MM-DD
  liters: number;
  goalLiters: number;
}

export interface NutritionNote {
  id: string;
  date: string;
  meal: "breakfast" | "lunch" | "dinner" | "snack" | "daily";
  note: string;
  proteinFocus: boolean;
}

export interface FitnessMilestone {
  id: string;
  title: string;
  targetValue: string;
  targetDate?: string;
  completed: boolean;
  completedAt?: string;
  note?: string;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  label: string;
  dataUrl?: string; // Legacy/offline local-only fallback preview
  storagePath?: string; // Firebase Storage path: users/{uid}/photos/{id}.jpg
  downloadUrl?: string; // Owner-scoped Firebase Storage download URL
}

export interface BodyState {
  weights: BodyWeightLog[];
  walks: WalkLog[];
  workouts: WorkoutLog[];
  waterLogs: Record<string, WaterLogEntry>;
  waterGoalLiters: number;
  nutritionNotes: NutritionNote[];
  milestones: FitnessMilestone[];
  photos: ProgressPhoto[];
}

// --- B. MIND ---
export interface MindHabit {
  id: string;
  title: string;
  category: "focus" | "sleep" | "health" | "learning" | "mindset";
  createdAt: string;
}

export interface MindFocusLog {
  id: string;
  date: string;
  label: string;
  durationMin: number;
  completed: boolean;
  createdAt: string;
}

export interface DistractionLog {
  id: string;
  date: string;
  trigger: string;
  category: "phone" | "youtube" | "social" | "overthinking" | "fatigue" | "other";
  durationMin: number;
  counterAction?: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  prompt?: string;
  content: string;
  updatedAt: string;
}

export interface MoodLog {
  id: string;
  date: string;
  mood: 1 | 2 | 3 | 4 | 5;
  label: "Drained" | "Low" | "Steady" | "Focused" | "Locked In";
  note?: string;
}

export interface MindState {
  habits: MindHabit[];
  habitLogs: Record<string, string[]>; // dateKey -> habitIds
  focusLogs: MindFocusLog[];
  distractions: DistractionLog[];
  journals: JournalEntry[];
  moods: MoodLog[];
}

// --- C. ACADEMICS ---
export type GradeLetter = "O" | "A+" | "A" | "B+" | "B" | "C" | "RA";

export interface SemesterItem {
  id: string;
  name: string;
  yearLabel: string;
  active: boolean;
}

export interface SubjectItem {
  id: string;
  semesterId: string;
  code: string;
  name: string;
  credits: number;
  internalMarks: number;
  internalMax: number;
  externalMarks: number;
  externalMax: number;
  progressPercent: number;
  grade?: GradeLetter;
}

export interface AssignmentItem {
  id: string;
  semesterId: string;
  subjectId?: string;
  title: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  status: "pending" | "in_progress" | "done";
  notes?: string;
}

export interface ExamItem {
  id: string;
  semesterId: string;
  subjectName: string;
  type: "CT1" | "CT2" | "CT3" | "Lab" | "End-Sem" | "Quiz";
  date: string;
  time?: string;
  venue?: string;
  syllabus?: string;
}

export interface RevisionItem {
  id: string;
  semesterId: string;
  subjectName: string;
  topic: string;
  confidence: "low" | "medium" | "high";
  targetDate?: string;
  done: boolean;
  completedAt?: string; // Actual completion date (YYYY-MM-DD in Asia/Kolkata)
}

export interface AcademicsState {
  semesters: SemesterItem[];
  subjects: SubjectItem[];
  assignments: AssignmentItem[];
  exams: ExamItem[];
  revisions: RevisionItem[];
}

// --- D. CAREER QUEST (Automotive Embedded Systems Engineering) ---
export type CareerDomainId =
  | "c-fundamentals"
  | "dsa"
  | "computer-arch"
  | "microcontrollers"
  | "arm-cortex-m"
  | "avr-stm32"
  | "embedded-c"
  | "automotive-electronics"
  | "can-communication"
  | "autosar"
  | "projects-sim";

export interface CareerMission {
  id: string;
  domainId: CareerDomainId;
  title: string;
  description: string;
  xp: number;
  difficulty: "Core" | "Intermediate" | "Advanced";
  isCustom?: boolean;
}

export interface CareerProjectDoc {
  id: string;
  title: string;
  domainId: CareerDomainId;
  status: "idea" | "building" | "simulated" | "hardware_done";
  hardwareOrSim: string;
  summary: string;
  repoUrl?: string;
  learnings?: string;
  updatedAt: string;
}

export interface CareerMilestone {
  id: string;
  title: string;
  targetDate?: string;
  completed: boolean;
  completedAt?: string;
  note?: string;
}

export interface CareerState {
  completedMissionIds: string[];
  completedMissionDates?: Record<string, string>; // missionId -> YYYY-MM-DD (Asia/Kolkata)
  missionNotes: Record<string, string>;
  customMissions: CareerMission[];
  projects: CareerProjectDoc[];
  milestones: CareerMilestone[];
}

// --- E. ENGLISH LAB ---
export interface SpeakingSession {
  id: string;
  date: string;
  topic: string;
  durationMin: number;
  selfRating: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  isWeeklyChallenge?: boolean;
}

export interface VocabItem {
  id: string;
  word: string;
  meaning: string;
  example: string;
  mastery: "learning" | "reviewing" | "mastered";
  addedDate: string;
}

export interface GrammarLog {
  id: string;
  date: string;
  topic: string;
  scoreText?: string;
  notes?: string;
  status: "practicing" | "confident";
}

export interface ReadingLog {
  id: string;
  date: string;
  title: string;
  type: "article" | "book" | "documentation" | "essay";
  minutes: number;
  takeaway?: string;
}

export interface WritingLog {
  id: string;
  date: string;
  title: string;
  prompt?: string;
  wordCount: number;
  content: string;
}

export interface ExamPrepSection {
  id: string;
  exam: "IELTS" | "TOEFL";
  skill: "Listening" | "Reading" | "Writing" | "Speaking";
  currentScore: string;
  targetScore: string;
  progressPercent: number;
  notes?: string;
}

export interface EnglishState {
  speaking: SpeakingSession[];
  vocab: VocabItem[];
  grammar: GrammarLog[];
  reading: ReadingLog[];
  writing: WritingLog[];
  examPrep: ExamPrepSection[];
  weeklyChallengeGoal: string;
}

// --- F. FINANCE ---
export interface FinanceTransaction {
  id: string;
  type: "income" | "expense";
  date: string; // YYYY-MM-DD
  amount: number;
  category: string;
  title: string;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  saved: number;
  target: number;
  targetDate?: string;
  note?: string;
}

export interface BudgetLimit {
  category: string;
  monthlyLimit: number;
}

export interface FinanceMilestone {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  completedAt?: string;
}

export interface FinanceState {
  transactions: FinanceTransaction[];
  savingsGoals: SavingsGoal[];
  budgets: BudgetLimit[];
  milestones: FinanceMilestone[];
}

// --- G. ROUTINES & GROWTH ---
export type RoutineBlock = "morning" | "college" | "bedtime";

export interface RoutineStep {
  id: string;
  block: RoutineBlock;
  title: string;
  timeHint?: string;
  createdAt: string;
}

export interface WeeklyReviewEntry {
  id: string;
  weekDate: string; // YYYY-MM-DD (IST)
  biggestWin: string;
  bottleneck: string;
  nextAdjustment: string;
  rating: 1 | 2 | 3 | 4 | 5;
  updatedAt: string;
}

export interface PersonalPrinciple {
  id: string;
  title: string;
  note: string;
  category: "discipline" | "health" | "engineering" | "mindset";
  createdAt: string;
}

export interface RoutinesState {
  steps: RoutineStep[];
  completionLogs: Record<string, string[]>; // dateKey -> stepIds completed
  weeklyReviews: WeeklyReviewEntry[];
  principles: PersonalPrinciple[];
}
