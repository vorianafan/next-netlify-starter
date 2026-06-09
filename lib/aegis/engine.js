// Aegis — the reasoning layers, expressed as pure functions over Memory.
//
// Everything here is deterministic and testable. The genuinely generative bits
// (creative event ideas, autonomous research) live behind the LLM seam in
// ai.js; this file is the "executive function" that decides WHEN to act and
// hands structured context to that seam.

// ---------------------------------------------------------------------------
// Layer 2: State Engine — "What is happening right now?"
// Derived from the most recent activity-log entries.
// ---------------------------------------------------------------------------
const STATE_FROM_TYPE = {
  focus: "Focused",
  learning: "Learning",
  working: "Working",
  workout: "Exercising",
  gaming: "Gaming",
  social: "Socializing",
  idle: "Idle",
  sleep: "Sleeping",
};

export function evaluateState(memory, now = Date.now()) {
  const log = memory.activityLog || [];
  const recent = log.filter((e) => now - e.t < 30 * 60 * 1000); // last 30 min

  if (recent.length === 0) return { state: "Idle", reason: "No recent activity." };

  // Boredom takes precedence over the raw activity type.
  const boredom = evaluateBoredom(memory, now);
  if (boredom.bored) return { state: "Bored", reason: boredom.reason };

  const last = recent[recent.length - 1];
  const state = STATE_FROM_TYPE[last.type] || "Idle";
  return { state, reason: `Most recent activity: ${last.label || last.type}.` };
}

// ---------------------------------------------------------------------------
// Layer 4: Boredom Engine — detects disengagement, not "what to do".
// Signals: rapid app switching, repetition, prolonged inactivity.
// ---------------------------------------------------------------------------
export function evaluateBoredom(memory, now = Date.now()) {
  const log = memory.activityLog || [];
  const windowMs = 30 * 60 * 1000;
  const recent = log.filter((e) => now - e.t < windowMs);

  const switches = recent.filter((e) => e.type === "app_switch").length;
  if (switches >= 15) {
    return {
      bored: true,
      score: Math.min(1, switches / 25),
      reason: `You have switched apps ${switches} times in 30 minutes. You appear disengaged.`,
    };
  }

  // Repetition: same label dominating the recent window.
  const counts = {};
  recent.forEach((e) => (counts[e.label] = (counts[e.label] || 0) + 1));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 8) {
    return {
      bored: true,
      score: 0.6,
      reason: `Repetitive behavior detected (“${top[0]}” ×${top[1]}). Time for a change.`,
    };
  }

  // Prolonged inactivity.
  if (log.length > 0) {
    const idleMs = now - log[log.length - 1].t;
    if (idleMs > 90 * 60 * 1000) {
      return {
        bored: true,
        score: 0.5,
        reason: `No engagement for ${Math.round(idleMs / 60000)} minutes.`,
      };
    }
  }

  return { bored: false, score: 0, reason: "Engagement looks healthy." };
}

// ---------------------------------------------------------------------------
// Layer 6: Social Intelligence — turn the community snapshot into insights.
// ---------------------------------------------------------------------------
export function evaluateSocial(memory) {
  const s = memory.social || {};
  const insights = [];
  if (s.activeUsersLastWeek > 0) {
    const delta = (s.activeUsers - s.activeUsersLastWeek) / s.activeUsersLastWeek;
    if (delta <= -0.1) {
      insights.push({
        severity: "warn",
        text: `Server activity dropped ${Math.round(Math.abs(delta) * 100)}% this week.`,
      });
    }
  }
  if (s.deadChannels && s.deadChannels.length) {
    insights.push({
      severity: "info",
      text: `${s.deadChannels.length} dead channels: ${s.deadChannels.join(", ")}.`,
    });
  }
  return insights;
}

// ---------------------------------------------------------------------------
// Layer 8: Health System — gaps vs. targets.
// ---------------------------------------------------------------------------
export function evaluateHealth(memory) {
  const h = memory.health || {};
  const insights = [];
  if (h.workoutsThisWeek < h.workoutTarget) {
    insights.push({
      severity: "warn",
      text: `${h.workoutsThisWeek}/${h.workoutTarget} workouts this week. Behind target.`,
    });
  }
  if (h.sleepHours && h.sleepHours < 7) {
    insights.push({ severity: "info", text: `Sleep averaging ${h.sleepHours}h — below 7h.` });
  }
  return insights;
}

// ---------------------------------------------------------------------------
// Layer 3 helper: prioritized goals (highest priority + lowest progress first).
// ---------------------------------------------------------------------------
export function prioritizedGoals(memory) {
  return [...(memory.goals || [])].sort((a, b) => {
    const sa = a.priority - a.progress / 20;
    const sb = b.priority - b.progress / 20;
    return sb - sa;
  });
}

// ---------------------------------------------------------------------------
// Gamification — XP → rank.
// ---------------------------------------------------------------------------
const RANKS = [
  { at: 0, name: "Intern" },
  { at: 100, name: "Analyst" },
  { at: 300, name: "Senior Analyst" },
  { at: 600, name: "Lead" },
  { at: 1000, name: "Director" },
];

export function rankFor(xp) {
  let rank = RANKS[0];
  for (const r of RANKS) if (xp >= r.at) rank = r;
  const next = RANKS.find((r) => r.at > xp);
  return {
    name: rank.name,
    next: next ? next.name : null,
    toNext: next ? next.at - xp : 0,
  };
}

// ---------------------------------------------------------------------------
// Layer 12: Executive Function — runs the per-cycle evaluation and produces a
// ranked action list. This is the "brain" loop from the spec:
//   evaluate_goals / state / boredom / health / social → generate_actions
// ---------------------------------------------------------------------------
export function executiveFunction(memory, now = Date.now()) {
  const state = evaluateState(memory, now);
  const boredom = evaluateBoredom(memory, now);
  const social = evaluateSocial(memory);
  const health = evaluateHealth(memory);
  const goals = prioritizedGoals(memory);

  const actions = [];

  // Boredom intervention is highest priority — the distinctive Aegis behavior.
  if (boredom.bored) {
    actions.push({
      kind: "intervention",
      priority: 100,
      title: "Re-engage",
      detail: boredom.reason,
      options: ["Discord event planning", "Workout", "Creative project", "Learning challenge"],
    });
  }

  // Health gaps.
  health.forEach((h, i) =>
    actions.push({ kind: "health", priority: 70 - i, title: "Health", detail: h.text })
  );

  // Social gaps → suggest acting on the top goal if it's the Discord one.
  social.forEach((s, i) =>
    actions.push({ kind: "social", priority: 60 - i, title: "Community", detail: s.text })
  );

  // Top goal nudge — surface the next undone subtask.
  const topGoal = goals[0];
  if (topGoal) {
    const next = (topGoal.subtasks || []).find((t) => !t.done);
    actions.push({
      kind: "goal",
      priority: 50 + topGoal.priority,
      title: topGoal.goal,
      detail: next ? `Next: ${next.text}` : "Review and set new subtasks.",
      goalId: topGoal.id,
    });
  }

  actions.sort((a, b) => b.priority - a.priority);
  return { state, boredom, social, health, goals, actions };
}
