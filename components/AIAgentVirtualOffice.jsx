import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Search,
  PenTool,
  Printer,
  DoorOpen,
  FlaskConical,
  FileText,
  Download,
  Play,
  Square,
  RotateCcw,
  Terminal,
  Brain,
  Sparkles,
  ChevronRight,
  Wrench,
  CornerDownRight,
  ArrowLeftRight,
  AlertTriangle,
} from "lucide-react";

/**
 * AI AGENT VIRTUAL OFFICE — foundation build
 * ==========================================
 * Single-file, Artifact-compatible React prototype.
 *
 * Architecture (per the design blueprint):
 *  - AGENTS are config objects in a registry (§3 extensibility).
 *  - PIPELINE is a declarative list of stages; the orchestrator dispatches
 *    each stage to whichever agent has the required *capability* (§3).
 *  - SERVICES is the seam to the outside world. MODE === 'simulated' runs
 *    local fake work; MODE === 'live' POSTs to /api/* endpoints (§4).
 *  - The LOG is a stream of typed events rendered with visual grammar (§5).
 *  - Personalities live in each agent's `voice` map (§6).
 *  - Output is streamed Markdown, rendered in a retro report box (§7).
 *
 * To go live later: set MODE = 'live' and implement the /api/* routes.
 */

// ===========================================================================
// CONFIG
// ===========================================================================
const MODE = "simulated"; // 'simulated' | 'live'
const API_BASE = "/api";

// Station coordinates as % of the office floor (single source of truth).
const STATIONS = {
  lobby: { x: 11, y: 50, label: "LOBBY" },
  research: { x: 70, y: 25, label: "RESEARCH_LAB" },
  writing: { x: 62, y: 74, label: "WRITING_ROOM" },
  printer: { x: 90, y: 74, label: "PRINTER" },
};

// --- Agent registry -------------------------------------------------------
// Adding "Devon the Developer" later = one more object here + a service.
const AGENTS = {
  robby: {
    id: "robby",
    name: "Robby",
    role: "Researcher",
    capabilities: ["research"],
    home: "lobby",
    accent: "cyan",
    icon: Search,
    // §6 — terse, analytical voice.
    voice: {
      start: () => "Query received. Parsing scope.",
      working: (kw) =>
        `Indexing corpus. Threads: ${kw.slice(0, 3).join(", ") || "n/a"}.`,
      tool: (kw) => ({
        call: `search("${kw[0] || "topic"}")`,
        result: `${3 + (kw.length % 4)} sources. Relevance 0.8+.`,
      }),
      detail: () => "Cross-referencing. Dedup complete.",
      done: () => "Brief compiled. Handoff ready.",
      handoff: () => "Wanda — package attached. Verified.",
    },
  },
  wanda: {
    id: "wanda",
    name: "Wanda",
    role: "Writer",
    capabilities: ["write", "print"],
    home: "writing",
    accent: "fuchsia",
    icon: PenTool,
    // §6 — florid, dramatic voice.
    voice: {
      start: () =>
        "Ah — a blank page, that most terrifying and beautiful of frontiers!",
      working: () =>
        "I shall coax these cold facts into something that breathes and aches.",
      detail: () =>
        "The opening must establish the ordinary before we dare to shatter it...",
      done: () => "It is finished. A small, trembling act of creation.",
      print: () => "To the printer! Let it be made flesh — or at least Markdown.",
    },
  },
};

// --- Declarative pipeline (fixed order, capability-dispatched) ------------
const PIPELINE = [
  {
    id: "research",
    requires: "research",
    station: "research",
    input: null,
    output: "ResearchBrief",
    taskState: "RESEARCHING",
  },
  {
    id: "write",
    requires: "write",
    station: "writing",
    input: "ResearchBrief",
    output: "Draft",
    taskState: "DRAFTING",
  },
  {
    id: "print",
    requires: "print",
    station: "printer",
    input: "Draft",
    output: "Document",
    taskState: "PRINTING",
  },
];

// Capability-based dispatch: who can perform this stage?
function assignAgent(capability) {
  return Object.values(AGENTS).find((a) =>
    a.capabilities.includes(capability)
  );
}

const PHASE_LABEL = {
  idle: "STANDBY",
  RESEARCHING: "RESEARCHING",
  HANDOFF: "HANDOFF",
  DRAFTING: "DRAFTING",
  PRINTING: "PRINTING",
  COMPLETE: "COMPLETE",
  CANCELLED: "CANCELLED",
  FAILED: "FAILED",
};

// ===========================================================================
// CONTENT GENERATION (simulated "work")
// ===========================================================================
const STOPWORDS = new Set(
  "a an the of in on at to for and or but with about into from by as is are was were be been being write writing report outline document paper essay create make this that these those it its your".split(
    " "
  )
);

function extractKeywords(brief) {
  const words = (brief || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  const seen = [];
  for (const w of words) if (!seen.includes(w)) seen.push(w);
  return seen.slice(0, 6);
}

const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

function generateMarkdown(brief) {
  const clean = (brief || "").trim() || "An Untitled Project";
  const kw = extractKeywords(clean);
  const topic = kw.length ? titleCase(kw.slice(0, 3).join(" ")) : clean;
  const themes = kw.length ? kw : ["scope", "context", "analysis", "tension"];
  const date = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const beats = [
    ["I. Opening — Establish the World", `Ground the reader in the setting and stakes of ${topic.toLowerCase()}. Introduce the central figure and the ordinary calm that is about to be disturbed.`],
    ["II. The Inciting Turn", `A discovery or disruption forces the question the whole piece will wrestle with. The comfortable assumption breaks.`],
    ["III. Rising Complication", `Consequences compound. Each key theme — ${themes.slice(0, 3).join(", ")} — is pressure-tested as the situation escalates.`],
    ["IV. Crisis / Reversal", `The protagonist confronts the hardest version of the dilemma. What looked like the goal is revealed to carry a cost.`],
    ["V. Resolution", `The threads converge on a deliberate note — not necessarily tidy, but earned — leaving the central idea reframed.`],
  ];

  return [
    `# ${topic}`,
    "",
    `> **Brief:** "${clean}"  `,
    `> Researched by **Robby** · Drafted by **Wanda** · ${date}`,
    "",
    `## Executive Summary`,
    `This document develops *"${topic}"* into a coherent, structured treatment. Robby gathered the source material and surfaced the core threads — *${themes.slice(0, 3).join(", ")}* — which Wanda shaped into the narrative and outline below. The aim is a draft that is immediately usable: clear in premise, deliberate in structure, explicit about where it can grow.`,
    "",
    `## Background & Framing`,
    `At its center this project concerns ${topic.toLowerCase()}. The research pass treated the brief as a *question* rather than a command: what must the reader understand first, what tension makes the subject worth exploring, and what payoff justifies their attention? The sections below are ordered so each one earns the next.`,
    "",
    `## Key Themes`,
    ...themes.map((t) => `- **${titleCase(t)}** — anchors one strand of "${topic}", giving the piece a motif to return to and a lens for deciding what belongs.`),
    "",
    `## Structured Outline`,
    ...beats.flatMap(([h, b]) => [`### ${h}`, b, ""]),
    `## Next Steps & Open Questions`,
    `- Pressure-test the premise with a second reader.`,
    `- Expand Section IV; it carries the emotional weight.`,
    `- Decide how literally vs. metaphorically to treat *${titleCase(themes[0])}*.`,
    "",
    `---`,
    `*Generated by the AI Agent Virtual Office — Robby & Wanda, ${date}.*`,
  ].join("\n");
}

// ===========================================================================
// SERVICE LAYER (§4) — the seam between agents and the outside world.
// doWork is identical in shape whether simulated or live; only the body
// of each service differs. AbortSignal threads through both modes.
// ===========================================================================
const sleep = (ms, signal) =>
  new Promise((res, rej) => {
    const t = setTimeout(res, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      rej(new DOMException("aborted", "AbortError"));
    });
  });

const services = {
  // Returns a structured ResearchBrief artifact.
  research: async ({ brief }, { signal }) => {
    if (MODE === "live") {
      const r = await fetch(`${API_BASE}/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
        signal,
      });
      if (!r.ok) throw new Error(`research ${r.status}`);
      return r.json();
    }
    await sleep(2600, signal);
    return { type: "ResearchBrief", keywords: extractKeywords(brief), brief };
  },

  // Consumes ResearchBrief, streams a Draft (Markdown) via onToken.
  write: async ({ brief }, { signal, onToken }) => {
    if (MODE === "live") {
      const r = await fetch(`${API_BASE}/write`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
        signal,
      });
      if (!r.ok) throw new Error(`write ${r.status}`);
      // NOTE: swap for a streaming reader when the live endpoint streams.
      const data = await r.json();
      onToken?.(data.markdown);
      return { type: "Draft", markdown: data.markdown };
    }
    const md = generateMarkdown(brief);
    // Simulate token streaming, line by line, into the preview/log.
    const lines = md.split("\n");
    let acc = "";
    for (const line of lines) {
      acc += line + "\n";
      onToken?.(acc);
      await sleep(70, signal);
    }
    return { type: "Draft", markdown: md };
  },

  // Turns a Draft into a downloadable Document.
  print: async ({ markdown, brief }, { signal }) => {
    if (MODE === "live") {
      const r = await fetch(`${API_BASE}/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markdown }),
        signal,
      });
      if (!r.ok) throw new Error(`render ${r.status}`);
      const blob = await r.blob();
      return { type: "Document", url: URL.createObjectURL(blob) };
    }
    await sleep(1200, signal);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    return { type: "Document", url: URL.createObjectURL(blob), brief };
  },
};

// ===========================================================================
// MAIN COMPONENT
// ===========================================================================
export default function AIAgentVirtualOffice() {
  const [brief, setBrief] = useState(
    "Write a sci-fi outline about memory erasure"
  );
  const [phase, setPhase] = useState("idle");
  const [logs, setLogs] = useState([]);
  const [markdown, setMarkdown] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [activePath, setActivePath] = useState(null);
  const [paperOut, setPaperOut] = useState(false);

  // Agent visual state. `dur` drives the CSS transition duration so movement
  // speed tracks distance (straight-line easing, §4 answer #4).
  const [robby, setRobby] = useState(spawn("robby"));
  const [wanda, setWanda] = useState(spawn("wanda"));

  const runningRef = useRef(false);
  const abortRef = useRef(null);
  const urlRef = useRef("");
  const logRef = useRef(null);
  const logId = useRef(0);
  const posRef = useRef({
    robby: { ...STATIONS[AGENTS.robby.home] },
    wanda: { ...STATIONS[AGENTS.wanda.home] },
  });

  const setterFor = { robby: setRobby, wanda: setWanda };

  // ----- logging (§5: typed events) -----
  const log = useCallback((agentId, level, content, payload) => {
    const ts = new Date().toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setLogs((p) => [
      ...p,
      { id: logId.current++, agentId, level, content, payload, ts },
    ]);
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs, markdown]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      abortRef.current?.abort();
    },
    []
  );

  // ----- movement: straight-line eased walk, duration ∝ distance -----
  const walkTo = useCallback(async (agentId, station, status) => {
    const from = posRef.current[agentId];
    const to = STATIONS[station];
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const dur = Math.min(2400, Math.max(650, Math.round(dist * 30)));
    posRef.current[agentId] = { x: to.x, y: to.y };
    setterFor[agentId]((s) => ({ ...s, x: to.x, y: to.y, dur, moving: true, status }));
    await sleep(dur, abortRef.current?.signal);
    setterFor[agentId]((s) => ({ ...s, moving: false }));
  }, []);

  const setStatus = (agentId, status, active = true) =>
    setterFor[agentId]((s) => ({ ...s, status, active }));

  // ----- orchestrator (§1 state machine) -----
  const run = useCallback(async () => {
    if (runningRef.current) return;
    if (!brief.trim()) {
      log("system", "error", "No brief provided. Enter one to begin.");
      return;
    }
    // fresh start / teardown
    runningRef.current = true;
    abortRef.current = new AbortController();
    setLogs([]);
    setMarkdown("");
    setPaperOut(false);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
    setDocUrl("");
    setRobby(spawn("robby"));
    setWanda(spawn("wanda"));
    posRef.current = {
      robby: { ...STATIONS[AGENTS.robby.home] },
      wanda: { ...STATIONS[AGENTS.wanda.home] },
    };

    const kw = extractKeywords(brief);
    log("system", "system", `Brief received: "${brief.trim()}"`);

    try {
      let artifact = { brief: brief.trim() };
      let prevAgent = null;

      for (const stage of PIPELINE) {
        if (!runningRef.current) return;
        const agent = assignAgent(stage.requires);
        if (!agent) throw new Error(`No agent can handle "${stage.requires}"`);

        // --- HANDOFF: if the baton passes between two different agents ---
        if (prevAgent && prevAgent.id !== agent.id) {
          setPhase("HANDOFF");
          setActivePath(`${prevAgent.home}-${agent.home}`);
          log(prevAgent.id, "action", prevAgent.voice.done?.());
          await walkTo(prevAgent.id, agent.home, "Handing over →");
          if (!runningRef.current) return;
          log(prevAgent.id, "handoff", prevAgent.voice.handoff?.(kw), {
            from: prevAgent.id,
            to: agent.id,
          });
          setStatus(agent.id, "Receiving 📎");
          await sleep(900, abortRef.current.signal);
          // courier returns home, idle
          walkTo(prevAgent.id, prevAgent.home, "");
          setStatus(prevAgent.id, "", false);
        }

        // --- TRANSIT: agent moves to the stage's station ---
        setPhase(stage.taskState);
        setActivePath(`${agent.home}-${stage.station}`);
        if (posRef.current[agent.id].x !== STATIONS[stage.station].x ||
            posRef.current[agent.id].y !== STATIONS[stage.station].y) {
          await walkTo(agent.id, stage.station, "Walking…");
        }
        if (!runningRef.current) return;

        // --- WORK: run the service for this capability ---
        artifact = await doStage(stage, agent, artifact, kw);
        if (!runningRef.current) return;
        prevAgent = agent;
      }

      // printer fires
      urlRef.current = artifact.url;
      setDocUrl(artifact.url);
      setPaperOut(true);
      setStatus("wanda", "Done! ✨");
      log("system", "system", "Report printed. Ready to download.");
      setPhase("COMPLETE");
      setActivePath(null);
    } catch (e) {
      if (e.name === "AbortError") {
        setPhase("CANCELLED");
        log("system", "system", "Run cancelled.");
      } else {
        setPhase("FAILED");
        log("system", "error", `Pipeline failed: ${e.message}`);
      }
    } finally {
      runningRef.current = false;
    }
  }, [brief, log, walkTo]);

  // Runs one pipeline stage's service + persona logging.
  async function doStage(stage, agent, artifact, kw) {
    const opts = { signal: abortRef.current.signal };
    if (stage.id === "research") {
      setStatus(agent.id, "Searching files…");
      log(agent.id, "thought", agent.voice.start());
      log(agent.id, "action", agent.voice.working(kw));
      const t = agent.voice.tool(kw);
      log(agent.id, "tool_call", t.call);
      const res = await services.research(artifact, opts);
      log(agent.id, "tool_result", t.result);
      log(agent.id, "thought", agent.voice.detail());
      return { ...artifact, ...res };
    }
    if (stage.id === "write") {
      setStatus(agent.id, "Drafting document…");
      log(agent.id, "thought", agent.voice.start());
      log(agent.id, "action", agent.voice.working());
      log(agent.id, "thought", agent.voice.detail());
      const res = await services.write(artifact, {
        ...opts,
        onToken: (md) => setMarkdown(md),
      });
      log(agent.id, "action", agent.voice.done());
      return { ...artifact, ...res };
    }
    if (stage.id === "print") {
      setStatus(agent.id, "Printing…");
      log(agent.id, "action", agent.voice.print());
      const res = await services.print(artifact, opts);
      return { ...artifact, ...res };
    }
    return artifact;
  }

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    runningRef.current = false;
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    runningRef.current = false;
    setPhase("idle");
    setLogs([]);
    setMarkdown("");
    setPaperOut(false);
    setActivePath(null);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
    setDocUrl("");
    setRobby(spawn("robby"));
    setWanda(spawn("wanda"));
    posRef.current = {
      robby: { ...STATIONS[AGENTS.robby.home] },
      wanda: { ...STATIONS[AGENTS.wanda.home] },
    };
  }, []);

  const busy = phase !== "idle" && phase !== "COMPLETE" &&
    phase !== "CANCELLED" && phase !== "FAILED";

  const fileName =
    (extractKeywords(brief).slice(0, 3).join("-") || "report") + ".md";

  return (
    <div className="min-h-screen w-full bg-[#070710] p-4 font-sans text-slate-200 sm:p-6">
      {/* ambient backdrop glow */}
      <div className="pointer-events-none fixed inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(900px 500px at 70% 0%, rgba(168,85,247,0.10), transparent 60%), radial-gradient(700px 500px at 0% 100%, rgba(34,211,238,0.08), transparent 60%)",
        }}
      />
      <div className="relative mx-auto max-w-7xl">
        {/* Header */}
        <header className="mb-5 flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-purple-500/15 p-2 ring-1 ring-purple-400/40 shadow-[0_0_24px_rgba(168,85,247,0.25)]">
            <Brain className="h-6 w-6 text-purple-300" />
          </div>
          <div>
            <h1 className="font-mono text-xl font-bold tracking-tight text-purple-100 sm:text-2xl">
              AI&nbsp;AGENT&nbsp;VIRTUAL&nbsp;OFFICE
            </h1>
            <p className="font-mono text-[11px] text-purple-300/60">
              after-hours · the agents are still working · MODE={MODE}
            </p>
          </div>
          <PhaseBadge phase={phase} />
        </header>

        {/* Brief input */}
        <div className="mb-5 rounded-2xl bg-[#0c0c1a]/80 p-4 ring-1 ring-purple-900/50 backdrop-blur">
          <label className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-300/70">
            ▌ Project Brief
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !busy && run()}
              placeholder="e.g. Write a sci-fi outline about memory erasure"
              className="flex-1 rounded-xl bg-black/50 px-4 py-3 font-mono text-sm text-cyan-100 placeholder-slate-600 outline-none ring-1 ring-purple-900/60 focus:ring-2 focus:ring-purple-500/70"
            />
            <div className="flex gap-2">
              {busy ? (
                <button onClick={cancel}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600/90 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-500">
                  <Square className="h-4 w-4" /> Stop
                </button>
              ) : (
                <button onClick={run}
                  className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_0_22px_rgba(168,85,247,0.45)] transition hover:bg-purple-500">
                  <Play className="h-4 w-4" />
                  {phase === "COMPLETE" || phase === "FAILED" || phase === "CANCELLED" ? "Run Again" : "Start Project"}
                </button>
              )}
              <button onClick={reset} title="Reset"
                className="inline-flex items-center justify-center rounded-xl bg-white/5 px-4 py-3 text-slate-300 ring-1 ring-white/10 transition hover:bg-white/10">
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          {/* ---------------- OFFICE FLOOR ---------------- */}
          <div className="rounded-2xl bg-[#0c0c1a]/80 p-4 ring-1 ring-purple-900/50 backdrop-blur">
            <div className="relative w-full overflow-hidden rounded-xl ring-1 ring-purple-900/40"
              style={{ height: 0, paddingBottom: "62%", background: "#06060f" }}>

              {/* neon grid */}
              <div className="absolute inset-0"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(168,85,247,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(168,85,247,0.10) 1px, transparent 1px)",
                  backgroundSize: "30px 30px",
                  maskImage: "radial-gradient(120% 90% at 50% 30%, black 55%, transparent 100%)",
                  WebkitMaskImage: "radial-gradient(120% 90% at 50% 30%, black 55%, transparent 100%)",
                }} />

              {/* corridor paths (SVG) */}
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                {[
                  ["lobby", "research"],
                  ["research", "writing"],
                  ["writing", "printer"],
                ].map(([a, b]) => {
                  const on = activePath === `${a}-${b}` || activePath === `${b}-${a}`;
                  return (
                    <line key={`${a}${b}`}
                      x1={STATIONS[a].x} y1={STATIONS[a].y}
                      x2={STATIONS[b].x} y2={STATIONS[b].y}
                      stroke={on ? "rgba(34,211,238,0.9)" : "rgba(168,85,247,0.18)"}
                      strokeWidth={on ? 0.7 : 0.4}
                      strokeDasharray="2 2"
                      style={on ? { filter: "drop-shadow(0 0 3px rgba(34,211,238,0.9))" } : undefined} />
                  );
                })}
              </svg>

              {/* rooms */}
              <Room x={2} y={6} w={26} h={88} accent="emerald" icon={DoorOpen} title="LOBBY / INPUT" active={phase === "RESEARCHING" && false} />
              <Room x={49} y={6} w={49} h={40} accent="cyan" icon={FlaskConical} title="RESEARCH_LAB" active={phase === "RESEARCHING"} />
              <Room x={49} y={54} w={49} h={40} accent="fuchsia" icon={PenTool} title="WRITING_ROOM" active={phase === "DRAFTING"} />

              {/* desks */}
              <Desk x={STATIONS.research.x} y={STATIONS.research.y + 10} />
              <Desk x={STATIONS.writing.x} y={STATIONS.writing.y + 10} />

              {/* printer */}
              <div className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${STATIONS.printer.x}%`, top: `${STATIONS.printer.y + 8}%` }}>
                <div className={`relative rounded-md bg-slate-800 p-2 ring-1 transition-all duration-500 ${
                  paperOut ? "ring-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.55)]" : "ring-purple-900/60"}`}>
                  <Printer className={`h-6 w-6 ${paperOut ? "text-amber-300" : "text-purple-300/70"}`} />
                  <div className={`absolute left-1/2 top-0 h-5 w-4 -translate-x-1/2 rounded-sm bg-slate-100 transition-all duration-700 ${
                    paperOut ? "-translate-y-4 opacity-100" : "translate-y-0 opacity-0"}`} />
                </div>
                <span className="mt-1 font-mono text-[9px] tracking-widest text-purple-300/50">PRINTER</span>
              </div>

              {/* agents */}
              {[["robby", robby], ["wanda", wanda]].map(([id, st]) => (
                <Avatar key={id} agent={AGENTS[id]} state={st} />
              ))}

              {/* scanline overlay */}
              <div className="pointer-events-none absolute inset-0 opacity-[0.10] mix-blend-overlay"
                style={{ backgroundImage: "repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 3px)" }} />
            </div>

            {/* download bar */}
            <div className="mt-4 flex items-center gap-3">
              {docUrl ? (
                <a href={docUrl} download={fileName}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-black shadow-[0_0_20px_rgba(16,185,129,0.4)] transition hover:bg-emerald-400">
                  <Download className="h-4 w-4" /> Download Report
                </a>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2.5 text-sm text-slate-500 ring-1 ring-white/10">
                  <FileText className="h-4 w-4" /> Report appears here when printed
                </div>
              )}
              {docUrl && <span className="font-mono text-xs text-purple-300/60">{fileName}</span>}
            </div>
          </div>

          {/* ---------------- LOG + REPORT ---------------- */}
          <div className="flex flex-col gap-5">
            {/* thought log */}
            <div className="flex flex-col rounded-2xl bg-[#0c0c1a]/80 ring-1 ring-purple-900/50 backdrop-blur">
              <div className="flex items-center gap-2 border-b border-purple-900/40 px-4 py-3">
                <Terminal className="h-4 w-4 text-emerald-400" />
                <span className="font-mono text-sm font-semibold tracking-wide text-emerald-200">agent_thought_log</span>
                {busy && <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />}
              </div>
              <div ref={logRef} className="relative h-[300px] overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed">
                <div className="pointer-events-none absolute inset-0 opacity-[0.06]"
                  style={{ backgroundImage: "repeating-linear-gradient(0deg,#fff 0,#fff 1px,transparent 1px,transparent 3px)" }} />
                {logs.length === 0 ? (
                  <p className="text-slate-600">$ awaiting brief… press “Start Project”.<span className="ml-0.5 animate-pulse">▌</span></p>
                ) : (
                  logs.map((l) => <LogLine key={l.id} entry={l} />)
                )}
              </div>
            </div>

            {/* report box */}
            <div className="flex min-h-[180px] flex-col rounded-2xl bg-[#0c0c1a]/80 ring-1 ring-purple-900/50 backdrop-blur">
              <div className="flex items-center gap-2 border-b border-purple-900/40 px-4 py-3">
                <FileText className="h-4 w-4 text-purple-300" />
                <span className="font-mono text-sm font-semibold tracking-wide text-purple-200">report.md</span>
                {busy && phase === "DRAFTING" && (
                  <span className="ml-auto font-mono text-[10px] text-fuchsia-300/80">streaming…</span>
                )}
              </div>
              <div className="max-h-[260px] overflow-y-auto px-5 py-4">
                {markdown ? (
                  <Markdown source={markdown} streaming={phase === "DRAFTING"} />
                ) : (
                  <p className="font-mono text-xs text-slate-600">// Wanda's draft will materialize here, line by line.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// SUB-COMPONENTS
// ===========================================================================
function spawn(id) {
  const a = AGENTS[id];
  const s = STATIONS[a.home];
  return { x: s.x, y: s.y, dur: 800, moving: false, active: false, status: "" };
}

const ACCENTS = {
  emerald: { ring: "ring-emerald-400/30", text: "text-emerald-300", glow: "rgba(16,185,129,0.25)", fill: "rgba(16,185,129,0.06)" },
  cyan: { ring: "ring-cyan-400/30", text: "text-cyan-300", glow: "rgba(34,211,238,0.30)", fill: "rgba(34,211,238,0.06)" },
  fuchsia: { ring: "ring-fuchsia-400/30", text: "text-fuchsia-300", glow: "rgba(217,70,239,0.30)", fill: "rgba(217,70,239,0.06)" },
};

function Room({ x, y, w, h, accent, icon: Icon, title, active }) {
  const a = ACCENTS[accent];
  return (
    <div className={`absolute rounded-xl ring-1 ${a.ring} transition-all duration-500`}
      style={{
        left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`,
        background: a.fill,
        boxShadow: active ? `0 0 30px ${a.glow}, inset 0 0 30px ${a.glow}` : "none",
      }}>
      <div className={`flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider ${a.text}`}>
        <Icon className="h-3.5 w-3.5" /> {title}
      </div>
    </div>
  );
}

function Desk({ x, y }) {
  return (
    <div className="absolute h-2.5 w-10 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-purple-300/15 ring-1 ring-purple-400/20"
      style={{ left: `${x}%`, top: `${y}%` }} />
  );
}

function Avatar({ agent, state }) {
  const a = ACCENTS[agent.accent];
  const Icon = agent.icon;
  const lit = state.active || state.moving;
  return (
    <div className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
      style={{ left: `${state.x}%`, top: `${state.y}%`, transition: `left ${state.dur}ms ease-in-out, top ${state.dur}ms ease-in-out` }}>
      {state.status ? (
        <div className="mb-1 max-w-[150px] whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-900 shadow-lg">
          {state.status}
        </div>
      ) : null}
      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-white transition-all duration-300 ${
          agent.accent === "cyan" ? "bg-cyan-500" : "bg-fuchsia-500"}`}
        style={{ boxShadow: lit ? `0 0 20px ${a.glow}, 0 0 6px ${a.glow}` : `0 0 8px ${a.glow}` }}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="mt-1 rounded bg-black/70 px-1.5 py-0.5 text-center font-mono leading-tight ring-1 ring-white/10">
        <div className="text-[10px] font-bold text-white">{agent.name}</div>
        <div className={`text-[8px] ${a.text}`}>{agent.role}</div>
      </div>
    </div>
  );
}

function PhaseBadge({ phase }) {
  const tone =
    phase === "COMPLETE" ? "text-emerald-300 ring-emerald-400/40 bg-emerald-500/10"
    : phase === "FAILED" ? "text-rose-300 ring-rose-400/40 bg-rose-500/10"
    : phase === "CANCELLED" ? "text-amber-300 ring-amber-400/40 bg-amber-500/10"
    : phase === "idle" ? "text-slate-300 ring-white/15 bg-white/5"
    : "text-purple-200 ring-purple-400/40 bg-purple-500/10";
  return (
    <span className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-wider ring-1 ${tone}`}>
      <Sparkles className="h-3.5 w-3.5" /> {PHASE_LABEL[phase] || phase}
    </span>
  );
}

// ----- log line: visual grammar by event type (§5) -----
function agentColor(id) {
  return id === "robby" ? "text-cyan-400" : id === "wanda" ? "text-fuchsia-400" : "text-emerald-400";
}
function agentTag(id) {
  return id === "robby" ? "[robby]" : id === "wanda" ? "[wanda]" : "[system]";
}

function LogLine({ entry }) {
  const { agentId, level, content, payload, ts } = entry;
  const color = agentColor(agentId);

  if (level === "handoff") {
    return (
      <div className="my-2 flex items-center gap-2">
        <div className="h-px flex-1 bg-gradient-to-r from-cyan-500/60 to-fuchsia-500/60" />
        <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-purple-300/80">
          <ArrowLeftRight className="h-3 w-3" /> handoff
        </span>
        <div className="h-px flex-1 bg-gradient-to-r from-fuchsia-500/60 to-cyan-500/60" />
        <span className="ml-1 italic text-fuchsia-300/80">{content}</span>
      </div>
    );
  }

  if (level === "tool_call") {
    return (
      <details className="group mb-1.5 ml-14 rounded border-l-2 border-cyan-500/40 bg-cyan-500/5 px-2 py-1">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-cyan-300/90">
          <Wrench className="h-3 w-3" /> <span>{content}</span>
          <ChevronRight className="ml-auto h-3 w-3 transition group-open:rotate-90" />
        </summary>
        <div className="mt-1 pl-4 text-slate-500">args resolved · executing query…</div>
      </details>
    );
  }
  if (level === "tool_result") {
    return (
      <div className="mb-1.5 ml-14 flex items-start gap-1.5 text-emerald-400/80">
        <CornerDownRight className="mt-0.5 h-3 w-3 shrink-0" /> <span>{content}</span>
      </div>
    );
  }

  const row = (children, extra = "") => (
    <div className={`mb-1.5 flex gap-2 ${extra}`}>
      <span className="shrink-0 text-slate-700">{ts}</span>
      <span className={`shrink-0 font-bold ${color}`}>{agentTag(agentId)}</span>
      {children}
    </div>
  );

  if (level === "thought")
    return row(<span className="italic text-slate-500">“{content}”</span>);
  if (level === "error")
    return row(
      <span className="flex items-center gap-1 text-amber-300">
        <AlertTriangle className="h-3 w-3" /> {content}
      </span>
    );
  if (level === "system")
    return row(<span className="text-emerald-300/90">{content}</span>);
  // action
  return row(
    <span className="text-slate-200">
      <span className={color}>▸ </span>{content}
    </span>
  );
}

// ----- tiny Markdown renderer (no deps) -----
function parseInline(text, keyBase) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((p, i) => {
    const k = `${keyBase}-${i}`;
    if (p.startsWith("**") && p.endsWith("**"))
      return <strong key={k} className="font-bold text-fuchsia-200">{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*"))
      return <em key={k} className="italic text-cyan-200">{p.slice(1, -1)}</em>;
    if (p.startsWith("`") && p.endsWith("`"))
      return <code key={k} className="rounded bg-black/60 px-1 text-emerald-300">{p.slice(1, -1)}</code>;
    return <span key={k}>{p}</span>;
  });
}

function Markdown({ source, streaming }) {
  const blocks = useMemo(() => {
    const lines = source.split("\n");
    const out = [];
    let list = null;
    lines.forEach((raw, i) => {
      const line = raw.replace(/\s+$/, "");
      if (/^- /.test(line)) {
        list = list || [];
        list.push(line.slice(2));
        return;
      }
      if (list) { out.push({ t: "ul", items: list, i }); list = null; }
      if (line === "") out.push({ t: "sp", i });
      else if (line === "---") out.push({ t: "hr", i });
      else if (/^### /.test(line)) out.push({ t: "h3", c: line.slice(4), i });
      else if (/^## /.test(line)) out.push({ t: "h2", c: line.slice(3), i });
      else if (/^# /.test(line)) out.push({ t: "h1", c: line.slice(2), i });
      else if (/^> /.test(line)) out.push({ t: "q", c: line.slice(2), i });
      else out.push({ t: "p", c: line, i });
    });
    if (list) out.push({ t: "ul", items: list, i: lines.length });
    return out;
  }, [source]);

  return (
    <div className="font-mono text-[12px] leading-relaxed text-slate-300">
      {blocks.map((b) => {
        switch (b.t) {
          case "h1": return <h1 key={b.i} className="mb-2 border-b border-purple-800/50 pb-1 text-base font-bold tracking-wide text-purple-200">{parseInline(b.c, b.i)}</h1>;
          case "h2": return <h2 key={b.i} className="mb-1 mt-3 text-sm font-bold text-cyan-300">▌ {parseInline(b.c, b.i)}</h2>;
          case "h3": return <h3 key={b.i} className="mb-1 mt-2 text-[13px] font-semibold text-fuchsia-300">{parseInline(b.c, b.i)}</h3>;
          case "q": return <blockquote key={b.i} className="my-1 border-l-2 border-purple-500/50 pl-2 text-[11px] italic text-slate-400">{parseInline(b.c, b.i)}</blockquote>;
          case "ul": return <ul key={b.i} className="my-1 space-y-0.5">{b.items.map((it, j) => <li key={j} className="flex gap-1.5"><span className="text-purple-400">›</span><span>{parseInline(it, `${b.i}-${j}`)}</span></li>)}</ul>;
          case "hr": return <hr key={b.i} className="my-2 border-purple-900/60" />;
          case "sp": return <div key={b.i} className="h-2" />;
          default: return <p key={b.i} className="mb-1 text-slate-300/90">{parseInline(b.c, b.i)}</p>;
        }
      })}
      {streaming && <span className="animate-pulse text-fuchsia-400">▌</span>}
    </div>
  );
}
