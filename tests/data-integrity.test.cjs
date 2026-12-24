/**
 * LOCK IN — Phase 1 Critical Data Integrity Test Suite
 *
 * Run with: node tests/data-integrity.test.cjs
 *
 * Covers:
 * 1. Undefined field sanitization (recursive, non-mutating, arrays, Date, sentinels)
 * 2. Null, false, 0, and "" preservation
 * 3. Nested map deletion (habit logs, water logs, sleep entries, optional task fields + deleteField())
 * 4. Task completion persistence (no undefined completedAt)
 * 5. Mission & revision completion dates (never regenerated with today's date)
 * 6. Failed Firestore writes (queued, attempts++, error thrown, never silently dropped)
 * 7. Offline queue retries & mid-flight conflict protection
 * 8. Duplicate operation prevention (opKey coalescing & idempotent full-doc replace)
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const Module = require("node:module");
const ts = require(path.resolve("node_modules/typescript"));

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lockin-integrity-"));
fs.writeFileSync(path.join(tmpDir, "package.json"), JSON.stringify({ type: "commonjs" }));

function compile(relPath) {
  const src = fs.readFileSync(path.resolve(relPath), "utf8");
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const target = path.join(tmpDir, relPath.replace(/\.ts$/, ".js"));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, out);
  return target;
}

const sanitizePath = compile("lib/firebase/sanitize.ts");
compile("lib/date.ts");
compile("lib/constants/career-roadmap.ts");
compile("lib/constants/progress.ts");
compile("lib/firebase/errors.ts");
const syncQueuePath = compile("lib/services/sync-queue.ts");
const storageAdapterPath = compile("lib/services/storage-adapter.ts");
const progressEnginePath = compile("lib/services/progress-engine.ts");
const firestoreHelperPath = compile("lib/firebase/firestore.ts");

// Controllable mock Firestore state
const remoteDocs = new Map();
let shouldFailSetDoc = false;
let setDocCalls = [];
let onSetDocHook = null;
class MockDeleteField {
  constructor() {
    this.__type = "MockDeleteField";
  }
}
const mockDeleteSentinel = Object.freeze(new MockDeleteField());

const mockFirestore = {
  deleteField: () => mockDeleteSentinel,
  getFirestore: () => ({}),
  initializeFirestore: () => ({}),
  persistentLocalCache: () => ({}),
  persistentMultipleTabManager: () => ({}),
  doc: (_db, ...segments) => ({ path: segments.join("/") }),
  getDoc: async (ref) => ({
    exists: () => remoteDocs.has(ref.path),
    data: () => remoteDocs.get(ref.path),
  }),
  setDoc: async (ref, data, options) => {
    setDocCalls.push({ path: ref.path, data, options });
    if (onSetDocHook) {
      await onSetDocHook(ref, data, options);
    }
    if (shouldFailSetDoc) {
      const err = new Error("Simulated network outage");
      err.code = "unavailable";
      throw err;
    }
    // Fail loudly just like real Cloud Firestore if any undefined value leaks through
    const checkNoUndefined = (val, keyPath) => {
      if (val === undefined) {
        throw new Error(`Unsupported field value: undefined at ${keyPath}`);
      }
      if (Array.isArray(val)) {
        val.forEach((v, i) => checkNoUndefined(v, `${keyPath}[${i}]`));
      } else if (val && typeof val === "object" && Object.getPrototypeOf(val) === Object.prototype) {
        for (const [k, v] of Object.entries(val)) {
          checkNoUndefined(v, `${keyPath}.${k}`);
        }
      }
    };
    checkNoUndefined(data, ref.path);

    if (options && options.merge) {
      const existing = remoteDocs.get(ref.path) ?? {};
      remoteDocs.set(ref.path, { ...existing, ...data });
    } else {
      remoteDocs.set(ref.path, JSON.parse(JSON.stringify(data)));
    }
  },
  onSnapshot: () => () => {},
};

const mockAuth = {
  getFirebaseAuth: () => ({ currentUser: { uid: "owner_1" } }),
  isAuthorizedOwner: (u) => Boolean(u && u.uid === "owner_1"),
};

const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, opts) {
  if (request.startsWith("@/") && request !== "@/lib/firebase/auth" && request !== "@/lib/firebase/config") {
    return path.join(tmpDir, request.slice(2) + ".js");
  }
  return origResolve.call(this, request, parent, isMain, opts);
};

const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "firebase/firestore") return mockFirestore;
  if (request === "@/lib/firebase/auth") return mockAuth;
  if (
    request === "@/lib/firebase/config" ||
    (request === "./config" && parent && parent.filename.includes("lib" + path.sep + "firebase"))
  ) {
    return { getFirebaseApp: () => ({}) };
  }
  return origLoad.call(this, request, parent, isMain);
};

// Mock browser globals
const localMap = new Map();
let onlineFlag = true;
global.window = {
  localStorage: {
    getItem: (k) => (localMap.has(k) ? localMap.get(k) : null),
    setItem: (k, v) => localMap.set(k, v),
    removeItem: (k) => localMap.delete(k),
  },
  dispatchEvent: () => {},
};
global.CustomEvent = class { constructor(name) { this.name = name; } };
Object.defineProperty(global, "navigator", {
  configurable: true,
  value: { get onLine() { return onlineFlag; } },
});

const { stripUndefinedDeep, omitRecordKeys } = require(sanitizePath);
const { buildNestedDeleteFields } = require(firestoreHelperPath);
const syncQueue = require(syncQueuePath);
const storageAdapter = require(storageAdapterPath);
const progressEngine = require(progressEnginePath);

(async () => {
  // --- TEST 1 & 2: Undefined sanitization + null/false/0/"" preservation + non-mutation ---
  const createdAt = new Date("2026-12-20T08:00:00.000Z");
  const sentinel = mockDeleteSentinel;
  const original = {
    title: "",
    count: 0,
    active: false,
    nullable: null,
    dropMe: undefined,
    createdAt,
    sentinel,
    nested: {
      keep: 0,
      keepEmpty: "",
      keepNull: null,
      keepFalse: false,
      omit: undefined,
    },
    arr: [1, undefined, null, false, 0, "", { a: 1, b: undefined }],
  };
  const cleaned = stripUndefinedDeep(original);
  // Original untouched
  assert.equal("dropMe" in original, true);
  assert.equal(original.arr.length, 7);
  // Undefined stripped
  assert.equal("dropMe" in cleaned, false);
  assert.equal("omit" in cleaned.nested, false);
  assert.equal("b" in cleaned.arr[5], false);
  // Valid falsy & null preserved
  assert.strictEqual(cleaned.title, "");
  assert.strictEqual(cleaned.count, 0);
  assert.strictEqual(cleaned.active, false);
  assert.strictEqual(cleaned.nullable, null);
  assert.strictEqual(cleaned.nested.keep, 0);
  assert.strictEqual(cleaned.nested.keepEmpty, "");
  assert.strictEqual(cleaned.nested.keepNull, null);
  assert.strictEqual(cleaned.nested.keepFalse, false);
  assert.deepEqual(cleaned.arr, [1, null, false, 0, "", { a: 1 }]);
  assert.ok(cleaned.createdAt instanceof Date);
  assert.equal(cleaned.createdAt.toISOString(), createdAt.toISOString());
  assert.equal(cleaned.sentinel, sentinel);
  console.log("PASS 1-2: Undefined sanitization & null/false/0/empty preservation.");

  // --- TEST 3: Nested map deletion (habitLogs, waterLogs, sleepEntries, optional fields, deleteField) ---
  const delPatch = buildNestedDeleteFields("habitLogs", ["2026-12-20", "bad.key", ""]);
  assert.deepEqual(Object.keys(delPatch), ["habitLogs.2026-12-20"]);
  assert.equal(delPatch["habitLogs.2026-12-20"], mockDeleteSentinel);

  const habitMap = { "2026-12-20": ["h1"], "2026-12-21": ["h2"] };
  assert.deepEqual(omitRecordKeys(habitMap, ["2026-12-20"]), { "2026-12-21": ["h2"] });

  // Verify full-doc replace deletes nested map keys in Firestore (no merge: true ghost keys!)
  await storageAdapter.saveModuleData("mind", {
    habits: [{ id: "h1", title: "Walk", category: "health", createdAt: "2026-12-20" }],
    habitLogs: { "2026-12-20": ["h1"], "2026-12-21": ["h1"] },
    focusLogs: [],
    distractions: [],
    journals: [],
    moods: [],
  });
  await storageAdapter.saveModuleData("mind", {
    habits: [{ id: "h1", title: "Walk", category: "health", createdAt: "2026-12-20" }],
    habitLogs: omitRecordKeys({ "2026-12-20": ["h1"], "2026-12-21": ["h1"] }, ["2026-12-20"]),
    focusLogs: [],
    distractions: [],
    journals: [],
    moods: [],
  });
  const storedMind = remoteDocs.get("users/owner_1/modules/mind");
  assert.equal("2026-12-20" in storedMind.habitLogs, false);
  assert.deepEqual(storedMind.habitLogs["2026-12-21"], ["h1"]);
  assert.equal(setDocCalls[setDocCalls.length - 1].options, undefined); // full replace, no merge

  // Water log & sleep entry & optional field deletion
  await storageAdapter.saveModuleData("body", {
    weights: [{ id: "w1", date: "2026-12-20", weightKg: 110, note: undefined }],
    walks: [],
    workouts: [],
    waterLogs: { "2026-12-20": { date: "2026-12-20", liters: 2.5, goalLiters: 3 } },
    waterGoalLiters: 3,
    nutritionNotes: [],
    milestones: [],
    photos: [],
  });
  assert.equal("note" in remoteDocs.get("users/owner_1/modules/body").weights[0], false);
  await storageAdapter.saveModuleData("body", {
    weights: [{ id: "w1", date: "2026-12-20", weightKg: 110 }],
    walks: [],
    workouts: [],
    waterLogs: omitRecordKeys({ "2026-12-20": { date: "2026-12-20", liters: 2.5, goalLiters: 3 } }, ["2026-12-20"]),
    waterGoalLiters: 3,
    nutritionNotes: [],
    milestones: [],
    photos: [],
  });
  assert.deepEqual(remoteDocs.get("users/owner_1/modules/body").waterLogs, {});
  console.log("PASS 3: Nested map deletion & optional field cleanup.");

  // --- TEST 4: Task completion persistence (no undefined completedAt) ---
  const completedTask = { id: "t1", title: "Walk", status: "completed", completedAt: "2026-12-20T10:00:00.000Z", microStep: undefined };
  const sanitizedCompleted = stripUndefinedDeep(completedTask);
  assert.equal("microStep" in sanitizedCompleted, false);
  assert.equal(sanitizedCompleted.completedAt, "2026-12-20T10:00:00.000Z");
  const uncheckedTask = { ...sanitizedCompleted, status: "todo", completedAt: undefined };
  const sanitizedUnchecked = stripUndefinedDeep(uncheckedTask);
  assert.equal("completedAt" in sanitizedUnchecked, false);
  console.log("PASS 4: Task completion persistence.");

  // --- TEST 5: Mission & revision completion dates never regenerated with today ---
  const sources = {
    dashboard: {
      transformationStartDate: "2026-12-01",
      tasks: [], habits: [], habitLogs: {}, weightEntries: [], sleepEntries: {},
      progressItems: [], focusSessions: [], xpEvents: [], updatedAt: "",
    },
    body: { weights: [], walks: [], workouts: [], waterLogs: {}, waterGoalLiters: 3, nutritionNotes: [], milestones: [], photos: [] },
    mind: { habits: [], habitLogs: {}, focusLogs: [], distractions: [], journals: [], moods: [] },
    academics: {
      semesters: [], subjects: [], assignments: [], exams: [],
      revisions: [
        { id: "r_dated", semesterId: "sem_4", subjectName: "OS", topic: "Paging", confidence: "high", done: true, completedAt: "2026-12-10" },
        { id: "r_legacy", semesterId: "sem_4", subjectName: "AI", topic: "Search", confidence: "medium", done: true },
      ],
    },
    career: {
      completedMissionIds: ["m_c_1", "m_c_2"],
      completedMissionDates: { m_c_1: "2026-12-12" }, // m_c_2 is legacy undated
      missionNotes: {}, customMissions: [], projects: [], milestones: [],
    },
    english: { speaking: [], vocab: [], grammar: [], reading: [], writing: [], examPrep: [], weeklyChallengeGoal: "" },
    finance: { transactions: [], savingsGoals: [], budgets: [], milestones: [] },
    settings: progressEngine.createEmptyProgressSettings(),
  };
  const activeDates = progressEngine.collectActiveDates(sources);
  assert.equal(activeDates.has("2026-12-10"), true);
  assert.equal(activeDates.has("2026-12-12"), true);
  const xp = progressEngine.computeDeduplicatedXpLedger(sources, activeDates);
  const m1 = xp.recentLedger.find((e) => e.eventId === "career_mission_m_c_1");
  const m2 = xp.recentLedger.find((e) => e.eventId === "career_mission_m_c_2");
  const r1 = xp.recentLedger.find((e) => e.eventId === "acad_rev_r_dated");
  const r2 = xp.recentLedger.find((e) => e.eventId === "acad_rev_r_legacy");
  assert.equal(m1.date, "2026-12-12");
  assert.equal(m2.date, ""); // MUST NOT be regenerated with today's date!
  assert.equal(r1.date, "2026-12-10");
  assert.equal(r2.date, ""); // MUST NOT be regenerated with today's date!
  console.log("PASS 5: Historical mission & revision completion dates preserved.");

  // --- TEST 6: Failed Firestore write stays queued & surfaces error ---
  shouldFailSetDoc = true;
  await assert.rejects(
    () => storageAdapter.saveModuleData("finance", { transactions: [{ id: "tx1", amount: 200 }], savingsGoals: [], budgets: [], milestones: [] }),
    /Queued offline/
  );
  assert.equal(syncQueue.hasPendingSync("module:finance"), true);
  const queuedFinance = syncQueue.getPendingSyncItems().find((i) => i.opKey === "module:finance");
  assert.ok(queuedFinance.lastError && queuedFinance.lastError.length > 0);
  // Failed flush keeps item queued & increments attempts
  const failedFlush = await syncQueue.flushPendingSyncQueue();
  assert.equal(failedFlush.flushed, 0);
  assert.equal(failedFlush.remaining, 1);
  assert.equal(syncQueue.getPendingSyncItems().find((i) => i.opKey === "module:finance").attempts, 1);
  shouldFailSetDoc = false;
  console.log("PASS 6: Failed Firestore writes stay queued with attempts & error tracking.");

  // --- TEST 7 & 8: Duplicate coalescing + mid-flight conflict protection ---
  onlineFlag = false;
  await storageAdapter.saveModuleData("finance", { transactions: [{ id: "tx1", amount: 200 }, { id: "tx2", amount: 300 }], savingsGoals: [], budgets: [], milestones: [] });
  await storageAdapter.saveModuleData("finance", { transactions: [{ id: "tx1", amount: 200 }, { id: "tx2", amount: 300 }, { id: "tx3", amount: 400 }], savingsGoals: [], budgets: [], milestones: [] });
  assert.equal(syncQueue.getPendingSyncCount(), 1); // coalesced into ONE opKey!
  const beforeFlush = syncQueue.getPendingSyncItems()[0];
  assert.equal(beforeFlush.payload.transactions.length, 3);

  // Simulate a user edit arriving WHILE an older flush upload is in-flight
  onlineFlag = true;
  let injectedNewerEdit = false;
  onSetDocHook = async () => {
    if (!injectedNewerEdit) {
      injectedNewerEdit = true;
      syncQueue.enqueueSync({
        opKey: "module:finance",
        kind: "module",
        moduleKey: "finance",
        payload: { transactions: [{ id: "tx_newer", amount: 999 }], savingsGoals: [], budgets: [], milestones: [] },
      });
    }
  };
  const conflictFlush = await syncQueue.flushPendingSyncQueue();
  onSetDocHook = null;
  // Newer edit MUST remain queued instead of being silently deleted!
  assert.equal(conflictFlush.remaining, 1);
  assert.equal(syncQueue.getPendingSyncItems()[0].payload.transactions[0].id, "tx_newer");

  // Final clean flush drains the newer edit and clears the queue
  const finalFlush = await syncQueue.flushPendingSyncQueue();
  assert.equal(finalFlush.flushed, 1);
  assert.equal(finalFlush.remaining, 0);
  assert.equal(remoteDocs.get("users/owner_1/modules/finance").transactions[0].id, "tx_newer");
  console.log("PASS 7-8: Duplicate coalescing, mid-flight conflict protection & idempotent reconnect flush.");

  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log("\nALL 8 PHASE 1 DATA INTEGRITY TESTS PASSED!");
})().catch((err) => {
  console.error("TEST FAILED:", err);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  process.exit(1);
});
