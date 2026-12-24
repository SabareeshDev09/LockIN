import type { ModuleConfig, ModuleId } from "@/types";

export const MODULES: ReadonlyArray<ModuleConfig> = [
  {
    id: "dashboard",
    label: "Command Center",
    shortLabel: "Home",
    href: "/",
    icon: "layout-dashboard",
    category: "core",
    description:
      "Your private daily overview across health, discipline, academics, career, and growth.",
    milestoneTag: "Milestone 1",
    status: "foundation",
    emptyStateTitle: "No activity logged yet",
    emptyStateDescription:
      "This workspace displays only real entries you record. Once tracking modules go live, your daily signals and trend charts will populate here automatically.",
    plannedFeatures: [
      {
        title: "Daily Readiness Brief",
        detail: "Sleep, walking target, focus blocks, and top academic priority.",
      },
      {
        title: "Momentum Score",
        detail: "Transparent score computed strictly from completed daily commitments.",
      },
    ],
    metricsPreview: [],
  },
  {
    id: "fitness",
    label: "Body",
    shortLabel: "Body",
    href: "/fitness",
    icon: "activity",
    category: "pillars",
    description:
      "Weight trends, walking distance, workout history, water intake, nutrition notes, milestones, and private photos.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "No fitness logs recorded",
    emptyStateDescription:
      "Log your first walk or weigh-in to begin tracking your physique transformation.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "discipline",
    label: "Mind",
    shortLabel: "Mind",
    href: "/discipline",
    icon: "target",
    category: "pillars",
    description:
      "Daily habits, streaks, focus timer, distraction log, journaling, mood tracking, and reflection prompts.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "No mind logs recorded",
    emptyStateDescription: "Build focus and self-awareness with daily habits and reflections.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "academics",
    label: "Academics",
    shortLabel: "Academics",
    href: "/academics",
    icon: "graduation-cap",
    category: "pillars",
    description:
      "Semesters, subjects, assignments, exam timetable, internal/external marks, CGPA calculator, and revision planner.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "No academic records yet",
    emptyStateDescription: "Add semesters and subjects to track grades and deadlines.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "career",
    label: "Career Quest",
    shortLabel: "Career",
    href: "/career",
    icon: "code-2",
    category: "pillars",
    description:
      "Personalized Automotive Embedded Systems Engineering roadmap — C, DSA, ARM Cortex-M, STM32, CAN, AUTOSAR, and projects.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "Career Quest ready",
    emptyStateDescription: "Start completing missions across the 11 automotive embedded domains.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "english",
    label: "English Lab",
    shortLabel: "English",
    href: "/english",
    icon: "message-square-text",
    category: "pillars",
    description:
      "Speaking tracker, vocabulary notebook, grammar, reading, writing, IELTS/TOEFL prep, and weekly speaking challenge.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "English Lab ready",
    emptyStateDescription: "Log speaking drills, vocabulary, reading, and writing entries.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "finance",
    label: "Finance",
    shortLabel: "Finance",
    href: "/finance",
    icon: "wallet",
    category: "pillars",
    description:
      "Income/allowance, expenses, savings goals, monthly budgets, financial learning milestones, and visual reports.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "No transactions recorded",
    emptyStateDescription: "Your private ledger stays empty until you log real entries.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "progress",
    label: "Progress Engine",
    shortLabel: "Progress",
    href: "/progress",
    icon: "trophy",
    category: "pillars",
    description:
      "Unified XP system, forgiving Asia/Kolkata streaks, dynamic achievements, weekly insights, and configurable rules.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "Progress Engine ready",
    emptyStateDescription: "Real XP, streaks, and insights update automatically from your logged data.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "routines",
    label: "Routines & Growth",
    shortLabel: "Routines",
    href: "/routines",
    icon: "sunrise",
    category: "pillars",
    description:
      "Morning launch, college-day reset, early-bedtime wind-down, weekly reviews, and personal principles.",
    milestoneTag: "Live",
    status: "ready",
    emptyStateTitle: "No routines configured yet",
    emptyStateDescription:
      "Design your morning launch, college-day reset, and early-bedtime wind-down checklist.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "profile",
    label: "Onboarding Profile",
    shortLabel: "Profile",
    href: "/profile",
    icon: "user-round",
    category: "system",
    description:
      "Editable baseline profile for Sabareesh — update academics, measurements, challenges, and goals anytime.",
    milestoneTag: "Milestone 1",
    status: "ready",
    emptyStateTitle: "Profile ready",
    emptyStateDescription: "Review and customize your starting details.",
    plannedFeatures: [],
    metricsPreview: [],
  },
  {
    id: "settings",
    label: "Settings & Privacy",
    shortLabel: "Settings",
    href: "/settings",
    icon: "shield-check",
    category: "system",
    description:
      "Single-user privacy status, Firebase configuration check, PWA installability, and design tokens.",
    milestoneTag: "Milestone 1",
    status: "ready",
    emptyStateTitle: "System settings",
    emptyStateDescription: "Inspect connection and privacy posture.",
    plannedFeatures: [],
    metricsPreview: [],
  },
];

export const MODULE_MAP: Record<ModuleId, ModuleConfig> = MODULES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ModuleId, ModuleConfig>
);

export const PRIMARY_NAV_IDS: ReadonlyArray<ModuleId> = [
  "dashboard",
  "fitness",
  "discipline",
  "academics",
  "career",
  "english",
  "finance",
  "progress",
  "routines",
];

export const SYSTEM_NAV_IDS: ReadonlyArray<ModuleId> = ["profile", "settings"];

export const MOBILE_BOTTOM_NAV_IDS: ReadonlyArray<ModuleId> = [
  "dashboard",
  "fitness",
  "discipline",
  "academics",
];
