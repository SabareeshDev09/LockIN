# LOCK IN — Personal Life Operating System

Private, single-user personal productivity, life-transformation, and engineering growth web application built exclusively for **Sabareesh**.

---

## 1. Final Project Structure

```text
lock in/
├── app/
│   ├── layout.tsx                   # Root layout, Google Fonts, AuthProvider, AuthGate, ReminderScheduler
│   ├── globals.css                  # Tailwind v4 design tokens, native mobile polish, safe-area utilities
│   ├── manifest.ts                  # PWA manifest (standalone, icons, maskable, 4 shortcuts)
│   ├── loading.tsx                  # Route skeleton loading UI
│   ├── error.tsx                    # Client error boundary
│   ├── not-found.tsx                # Custom 404 screen
│   ├── page.tsx                     # Command Center Dashboard (/)
│   ├── login/page.tsx               # Dedicated Auth screen (Login / Initial Setup / Reset)
│   ├── offline/page.tsx             # Offline fallback screen (bypasses AuthGate spinner)
│   ├── fitness/page.tsx             # A. BODY module
│   ├── discipline/page.tsx          # B. MIND module
│   ├── academics/page.tsx           # C. ACADEMICS module
│   ├── career/page.tsx              # D. CAREER QUEST (Automotive Embedded Systems)
│   ├── english/page.tsx             # E. ENGLISH LAB module
│   ├── finance/page.tsx             # F. FINANCE module
│   ├── progress/page.tsx            # Gamification & Personal Progress Engine
│   ├── routines/page.tsx            # Placeholder shell (not yet implemented)
│   ├── profile/page.tsx             # Editable Onboarding Profile
│   └── settings/page.tsx            # Auth, UID, Reminders, Export, Account Deletion & PWA
├── components/
│   ├── app-shell.tsx                # Responsive shell + ConnectivityBanner + InstallPrompt
│   ├── brand-mark.tsx               # LOCK IN geometric monogram & wordmark
│   ├── mobile-nav.tsx               # Mobile header, bottom bar & "More" drawer sheet
│   ├── module-icon.tsx              # Centralized Lucide icon resolver
│   ├── pwa-register.tsx             # Production SW registration & SKIP_WAITING update flow
│   ├── sidebar-nav.tsx              # Collapsible desktop sidebar, tablet rail & Sign Out
│   ├── auth/
│   │   ├── auth-provider.tsx        # Firebase AuthContext & single-owner enforcement
│   │   ├── auth-gate.tsx            # Route protection (allows /login & /offline cleanly)
│   │   └── auth-screen.tsx          # Login, bootstrap registration & password reset UI
│   ├── dashboard/
│   │   ├── dashboard-view.tsx       # 13-feature interactive Command Center
│   │   ├── date-selector.tsx        # Date picker & 7-day history strip
│   │   ├── habit-tracker-card.tsx   # Daily habit checklist + optional starter templates
│   │   ├── pillar-progress-cards.tsx# Academic & Career dashboard progress trackers
│   │   ├── sleep-summary-card.tsx   # Bedtime/wake duration, quality & 7-day avg
│   │   ├── start-now-modal.tsx      # 5-minute anti-procrastination countdown modal
│   │   ├── task-panel.tsx           # Selected-day task CRUD & START NOW launcher
│   │   ├── transformation-progress.tsx # Editable 90-day transformation bar
│   │   ├── upcoming-tasks-card.tsx  # Future scheduled tasks & reschedule
│   │   ├── weekly-activity-card.tsx # Recharts 7-day stacked activity chart
│   │   └── weight-chart-card.tsx    # Recharts weight trend & weigh-in logger
│   ├── modules/
│   │   ├── academics-module.tsx     # Semesters, subjects, marks, deadlines, exams, CGPA, revision
│   │   ├── body-module.tsx          # Weights, walks, workouts, water, nutrition, milestones, photos
│   │   ├── career-module.tsx        # 11-domain Automotive Embedded Systems quest
│   │   ├── english-module.tsx       # Speaking, vocab, grammar, reading, writing, IELTS/TOEFL
│   │   ├── finance-module.tsx       # Ledger, savings, budgets, Recharts reports, learning
│   │   ├── mind-module.tsx          # Habits, streaks, focus timer, distractions, journal, mood
│   │   ├── module-header.tsx        # Shared module header with storage source badge
│   │   ├── module-placeholder.tsx   # Placeholder view used by /routines
│   │   ├── profile-editor.tsx       # Editable onboarding profile form
│   │   ├── progress-engine-view.tsx # Deduplicated XP, forgiving streaks, achievements, insights
│   │   └── settings-view.tsx        # Owner session, export, account deletion, reminders, tokens
│   ├── pwa/
│   │   ├── connectivity-banner.tsx  # Live offline status & pending sync queue flush control
│   │   ├── install-prompt.tsx       # Dismissible beforeinstallprompt UI
│   │   ├── reminder-scheduler.tsx   # Once-per-IST-day notification scheduler (explicit perm only)
│   │   └── reminders-panel.tsx      # Configurable Daily/Habit/Study/Sleep reminders
│   └── ui/                          # Radix + CVA primitives (badge, button, card, dialog, etc.)
├── hooks/
│   ├── use-dashboard.ts
│   ├── use-module-store.ts
│   ├── use-profile.ts
│   ├── use-progress-engine.ts
│   └── use-sidebar.ts
├── lib/
│   ├── date.ts                      # Local + Asia/Kolkata (IST) date & sleep math utilities
│   ├── utils.ts                     # cn(), greeting, date formatting, BMI
│   ├── constants/
│   │   ├── career-roadmap.ts        # 11 domains, 33 missions, achievement rules
│   │   ├── dashboard.ts             # XP defaults, categories, explicit starter templates
│   │   ├── default-profile.ts       # Sabareesh's editable starting profile
│   │   ├── navigation.ts            # Single source of truth for nav & routes
│   │   └── progress.ts              # Configurable XP/target/rank defaults
│   ├── firebase/
│   │   ├── config.ts                # Lazy Firebase initialization & env diagnostics
│   │   ├── auth.ts                  # Login, bootstrap registration, reset, reauth, delete
│   │   ├── errors.ts                # Human-readable Firebase error mapping
│   │   └── firestore.ts             # Persistent IndexedDB cache & allowlisted module keys
│   └── services/
│       ├── account-service.ts       # Reauth -> delete Firestore docs -> delete Auth -> wipe local
│       ├── dashboard-service.ts     # Firestore-first + real-time + sync queue + analytics
│       ├── data-portability.ts      # Timestamped JSON export & localStorage clear
│       ├── profile-service.ts       # Firestore-first + real-time + sync queue
│       ├── progress-engine.ts       # Deduplicated XP, forgiving streaks, achievements, insights
│       ├── reminders.ts             # IST reminder matching & Notification API wrapper
│       ├── storage-adapter.ts       # Generic Firestore-first + real-time + sync queue adapter
│       └── sync-queue.ts            # Deterministic opKey coalescing offline sync queue
├── public/
│   ├── sw.js                        # Production v2 service worker
│   ├── icon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-maskable-512.png
│   └── apple-touch-icon.png
├── tests/
│   └── firestore-rules.test.mjs     # Firebase Emulator security rules test suite
├── types/
│   ├── index.ts
│   ├── modules.ts
│   ├── progress.ts
│   └── css.d.ts
├── .env.example                     # Safe template (no secrets)
├── firebase.json                    # Firestore & Storage rules + emulator config
├── firestore.rules                  # Restrictive single-owner Firestore rules
├── storage.rules                    # Restrictive single-owner Storage rules
├── next.config.ts                   # Security headers, SW cache headers, tracing root
├── postcss.config.mjs
├── tsconfig.json                    # Strict TypeScript 5.8 + noUncheckedIndexedAccess
└── PROJECT.md
```

---

## 2. Installation Instructions

**Prerequisites:** Node.js 20+ (verified on Node 24) and npm 10+.

```bash
npm install
npm run typecheck
npm run build
npm run start
```

For local development with hot reload:

```bash
npm run dev
```

Open `http://localhost:3000`.

---

## 3. Environment Variable Documentation

Copy `.env.example` to `.env.local` (never commit `.env.local` — it is ignored by `.gitignore`):

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Yes (for cloud) | Firebase Web App API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Yes (for cloud) | `<project-id>.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Yes (for cloud) | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Yes (for cloud) | `<project-id>.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Yes (for cloud) | Numeric sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Yes (for cloud) | Web app ID (`1:...:web:...`) |
| `NEXT_PUBLIC_OWNER_UID` | Strongly recommended | Single authorized owner UID; locks registration off in the app |

When the 6 Firebase keys are omitted, LOCK IN runs in safe **local device preview mode**.

---

## 4. Firebase Configuration Guide

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Go to **Security → Authentication → Get started → Sign-in method** and enable **Email/Password** only.
3. Go to **Databases and storage → Firestore Database → Create database** in **production mode** (`asia-south1`).
4. Register a Web App in **Project settings → Your apps (`</>`)** and populate `.env.local`.
5. Register your single owner account at `/login` → **Initial owner setup**.
6. Copy your **Firebase UID** from `/settings` (or Authentication → Users) and:
   - Set `NEXT_PUBLIC_OWNER_UID=<your-uid>` in `.env.local`.
   - Ensure `firestore.rules` and `storage.rules` match that UID.
7. Publish `firestore.rules` in **Firestore Database → Rules** (and `storage.rules` in **Storage → Rules** when Storage is enabled).
   - Ensure all 9 module IDs are allowlisted: `["body", "mind", "academics", "career", "english", "finance", "progress", "reminders", "routines"]`.
8. In **Security → Authentication → Settings → User actions**, disable **Enable create (sign-up)** so public registration is blocked at the backend.

### Running the Security Rules Emulator Test

```bash
npm install -D @firebase/rules-unit-testing firebase-tools
firebase emulators:exec --only firestore "node tests/firestore-rules.test.mjs"
```

---

## 5. Deployment Instructions (Vercel)

1. Push this repository to a **private** GitHub repository (confirm `.env.local` is **not** committed — run `git status` before pushing).
2. In [Vercel](https://vercel.com), click **Add New → Project** and import your private repository.
3. Framework Preset is automatically detected as **Next.js**.
4. Under **Environment Variables**, add all **7** variables from `.env.local` (including `NEXT_PUBLIC_OWNER_UID`).
5. Click **Deploy**.
6. After Vercel assigns your production domain (e.g. `your-app.vercel.app`), add that domain in **Firebase Console → Security → Authentication → Settings → Authorized domains**.
7. Open the HTTPS Vercel URL on Android Chrome to verify the native PWA install prompt, offline fallback, and app shortcuts.

---

## 6. Known Limitations

1. **Routines & Growth (`/routines`) is still a placeholder shell** — not yet implemented as a full CRUD module.
2. **Body progress photos currently store compressed base64 data URLs** inside the `modules/body` Firestore document / `localStorage` (capped at ~750 KB total to stay under Firestore's 1 MiB document limit). Moving photos to **Firebase Storage** (`storage.rules` is already prepared) is recommended before uploading many photos.
3. **Local Web Notifications only trigger while a tab or installed PWA window is open** — notifications when the app is completely closed require a server-side Web Push (VAPID) backend.
4. **Live Chrome DevTools visual QA and Firebase Emulator rules execution** were not run in this environment because Chrome remote debugging and `firebase` CLI were not installed locally. Both should be executed once available.
5. **Cross-module Dashboard widgets vs standalone modules** — Dashboard maintains its own fast daily state (`dashboard/state`), while `BODY` / `MIND` / `ACADEMICS` / `CAREER` / `ENGLISH` / `FINANCE` maintain independent documents (`modules/*`). The **Progress Engine (`/progress`)** aggregates across *all* of them.
6. **Firebase Web API key visibility** — `NEXT_PUBLIC_FIREBASE_*` values are embedded in client JS by design in Firebase web apps; actual data security is enforced strictly by Authentication + server-side `firestore.rules` (and disabling sign-ups).
7. **2 low/moderate transitive `npm audit` notices** may appear in upstream packages; keep dependencies updated periodically.

---

## 7. Feature Status Summary

### Completed & Audited
- Phase 3 Final Polish: built full **Routines & Growth (`/routines`)** module (`components/modules/routines-module.tsx` — Morning/College/Bedtime blueprints, starter steps, Weekly Review Ritual, Personal Principles & Notes), added inline per-mission **`missionNotes`** editing inside Career Quest (`/career`), and upgraded Body progress photos to **Firebase Storage** (`lib/firebase/storage.ts`, `users/{uid}/photos/{id}.jpg`) with automatic local fallback.
- Phase 1 Data Integrity Repair: recursive `stripUndefinedDeep()` sanitizer, `ignoreUndefinedProperties: true`, `buildNestedDeleteFields()`, full-document `setDoc` replacements eliminating ghost nested map keys, real `completedAt` / `completedMissionDates` timestamps, hardened conflict-safe `sync-queue.ts`, and `tests/data-integrity.test.cjs` (8/8 passing).
- Phase 2 Architecture Consolidation: extracted shared `lib/services/module-schemas.ts` (zero duplicated schemas), moved persistence side effects out of React `setState` updaters (`use-module-store.ts`, `use-dashboard.ts`), added real-time `onSnapshot` listeners to `use-progress-engine.ts`, unified XP/level/rank/streak display across Dashboard (`/`), Career Quest (`/career`), Mind (`/discipline`), and Progress Engine (`/progress`), and configured ESLint CLI (`eslint.config.mjs`, `npm run lint` passing with 0 errors & 0 warnings).
- Next.js 15 App Router, strict TypeScript 5.8, Tailwind CSS v4 dark design system (`#090B0A`, `#151A17`, `#A3FF65`).
- Collapsible desktop sidebar, tablet icon rail, mobile top bar + bottom bar + "More" sheet.
- Editable Onboarding Profile (`/profile`) with Sabareesh's starting values.
- Complete 13-feature interactive Command Center (`/`) including `START NOW` 5-minute countdown modal, 90-day transformation tracker, date selector & 7-day history strip, tasks, habits, streak, XP, weight chart, weekly activity chart, sleep summary, and academic/career progress cards.
- All 6 independent CRUD/filter/history modules: **BODY** (`/fitness`), **MIND** (`/discipline`), **ACADEMICS** (`/academics`), **CAREER QUEST** (`/career` — 11 Automotive Embedded Systems domains, 33 missions), **ENGLISH LAB** (`/english`), **FINANCE** (`/finance`).
- **Progress Engine** (`/progress`): `Asia/Kolkata` timezone helpers, mathematically deduplicated XP ledger, small/standard/major differentiation, forgiving grace-day daily & weekly streaks, 9 dynamic achievements, transparent rule-based weekly insights, configurable XP rules & targets.
- **Firebase Integration**: Email/password auth, login/logout, bootstrap-only registration, password reset, single-owner `AuthGate` (allowing `/login` & `/offline`), persistent Firestore cache, real-time `onSnapshot` sync, JSON data export, secure re-authenticated account deletion, restrictive `firestore.rules` & `storage.rules`.
- **Full PWA**: Manifest with shortcuts & maskable/Apple icons, v2 service worker, `/offline` route, `beforeinstallprompt` install banner, deduplicated offline sync queue (`sync-queue.ts`), explicit-permission notification management & IST reminders (`/settings`).

### Incomplete / Future Roadmap
- Enable Firebase Storage bucket in Firebase Console and publish `storage.rules` for cloud progress photos (code is live with automatic local fallback).
- Background closed-app push notifications (VAPID server).
- Live execution of `tests/firestore-rules.test.mjs` against Firebase Emulator + visual Playwright/Chrome DevTools screenshot verification on real mobile hardware.
- Production deployment to Vercel + adding Vercel domain to Firebase Auth Authorized Domains.
