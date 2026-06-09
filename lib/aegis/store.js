// Aegis — Layer 1: Permanent Memory
//
// The memory layer is the agent's understanding of the user. It persists the
// full profile to the browser (localStorage) so a single-user personal tool
// works with zero backend. When you later add a database, only this module
// needs to change — everything else reads/writes through it.

const STORAGE_KEY = "aegis.memory.v1";

// ---------------------------------------------------------------------------
// Seed data — the agent's starting model of Raphael. Edited live by the app.
// ---------------------------------------------------------------------------
export function seedMemory() {
  return {
    profile: {
      name: "Raphael",
      // Behavior patterns the agent reasons about (Layer 1).
      behaviors: [
        { id: "b1", text: "Most productive at night", confidence: 0.8 },
        { id: "b2", text: "Gets bored after repetitive work", confidence: 0.7 },
        { id: "b3", text: "Enjoys social interaction", confidence: 0.9 },
      ],
      interests: ["Community management", "Gaming", "AI", "Technology"],
    },

    // Layer 3: Goal Management — every goal is a structured object.
    goals: [
      {
        id: "g_discord",
        goal: "Grow Discord Server",
        priority: 9,
        deadline: null,
        progress: 35,
        subtasks: [
          { text: "Improve onboarding", done: false },
          { text: "Host events", done: false },
          { text: "Recruit staff", done: false },
        ],
      },
      {
        id: "g_python",
        goal: "Learn Python",
        priority: 7,
        deadline: null,
        progress: 35,
        subtasks: [
          { text: "Finish basics course", done: true },
          { text: "Build a CLI project", done: false },
          { text: "Learn async", done: false },
        ],
      },
      {
        id: "g_weight",
        goal: "Lose 15 pounds",
        priority: 8,
        deadline: null,
        progress: 20,
        subtasks: [
          { text: "Workout 3x / week", done: false },
          { text: "Track calories", done: false },
        ],
      },
    ],

    // Layer 7: Learning Engine — tracked skills (0-100).
    skills: [
      { name: "Python", level: 35 },
      { name: "Community Management", level: 80 },
      { name: "Video Editing", level: 15 },
    ],

    // Layer 8: Health System — latest known inputs.
    health: {
      weightLbs: 185,
      targetLbs: 170,
      sleepHours: 6.5,
      workoutsThisWeek: 1,
      workoutTarget: 3,
    },

    // Layer 6: Social Intelligence — community snapshot (mock until Discord is
    // connected with a real bot token).
    social: {
      server: "My Discord",
      activeUsers: 42,
      activeUsersLastWeek: 58, // → -28% this week, drives a real insight
      deadChannels: ["#introductions", "#off-topic"],
      lastEvent: null,
    },

    // Layer 4/2 input: rolling activity log the State + Boredom engines read.
    // Each entry: { t: epoch_ms, type: "app_switch"|"focus"|"workout"|..., label }
    activityLog: [],

    // Gamification (Simulated Jobs) — XP accrues from completed actions.
    career: {
      title: "Community Operations Analyst",
      xp: 120,
    },

    // Historical data (Layer 1) — completed things, for the behavioral profile.
    history: [],

    meta: { createdAt: Date.now(), updatedAt: Date.now() },
  };
}

// ---------------------------------------------------------------------------
// Persistence — localStorage now; swap this pair for DB calls later.
// ---------------------------------------------------------------------------
export function loadMemory() {
  if (typeof window === "undefined") return seedMemory();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = seedMemory();
      saveMemory(fresh);
      return fresh;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.warn("Aegis: failed to load memory, reseeding.", e);
    return seedMemory();
  }
}

export function saveMemory(memory) {
  if (typeof window === "undefined") return;
  memory.meta = { ...(memory.meta || {}), updatedAt: Date.now() };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
}

export function resetMemory() {
  if (typeof window === "undefined") return seedMemory();
  const fresh = seedMemory();
  saveMemory(fresh);
  return fresh;
}
