import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  PenTool,
  Printer,
  DoorOpen,
  FlaskConical,
  FileText,
  Download,
  Play,
  RotateCcw,
  Terminal,
  Brain,
  Sparkles,
} from "lucide-react";

/**
 * AI Agent Virtual Office
 * ------------------------
 * A single-file, self-contained React prototype that visualizes two AI agents
 * ("Robby the Researcher" and "Wanda the Writer") collaborating to turn a
 * project brief into a downloadable report.
 *
 * Drop this straight into a Claude Artifact — it only needs React, Tailwind,
 * and lucide-react, all of which are available in the Artifact runtime.
 */

// ---------------------------------------------------------------------------
// Station coordinates (percentage of the office floor container)
// ---------------------------------------------------------------------------
const STATIONS = {
  lobby: { x: 11, y: 50, label: "Lobby" },
  research: { x: 70, y: 24, label: "Research Lab" },
  writing: { x: 64, y: 74, label: "Writing Room" },
  handoff: { x: 73, y: 74, label: "Writing Room" }, // Robby stands next to Wanda
  printer: { x: 90, y: 74, label: "Printer" },
};

const STOPWORDS = new Set(
  "a an the of in on at to for and or but with about into from by as is are was were be been being write writing report outline document paper essay create make about over under this that these those it its".split(
    " "
  )
);

// ---------------------------------------------------------------------------
// Content generator — produces a structured, readable document seeded by the
// user's brief. (No network calls; deterministic templating.)
// ---------------------------------------------------------------------------
function extractKeywords(brief) {
  const words = brief
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  const seen = [];
  for (const w of words) if (!seen.includes(w)) seen.push(w);
  return seen.slice(0, 6);
}

function titleCase(str) {
  return str.replace(/\b\w/g, (c) => c.toUpperCase());
}

function generateReport(brief) {
  const clean = brief.trim() || "An Untitled Project";
  const keywords = extractKeywords(clean);
  const topic =
    keywords.length > 0 ? titleCase(keywords.slice(0, 3).join(" ")) : clean;
  const date = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const themes =
    keywords.length > 0
      ? keywords
      : ["scope", "context", "analysis", "implications"];

  const bar = "=".repeat(64);
  const thin = "-".repeat(64);

  const sections = [];

  sections.push(bar);
  sections.push(`PROJECT REPORT: ${topic.toUpperCase()}`);
  sections.push(bar);
  sections.push("");
  sections.push(`Prepared by:  Robby (Research) & Wanda (Writing)`);
  sections.push(`Department:   AI Agent Virtual Office`);
  sections.push(`Date:         ${date}`);
  sections.push("");
  sections.push(`Original brief:`);
  sections.push(`  "${clean}"`);
  sections.push("");

  sections.push("1. EXECUTIVE SUMMARY");
  sections.push(thin);
  sections.push(
    wrap(
      `This document responds to the brief above by developing "${topic}" into a ` +
        `coherent, structured treatment. Robby gathered the relevant material and ` +
        `surfaced the core threads — ${themes
          .slice(0, 3)
          .join(", ")} — which Wanda then shaped into the narrative and outline that ` +
        `follow. The aim is a draft that is immediately usable: clear in its premise, ` +
        `deliberate in its structure, and explicit about where it can be expanded.`
    )
  );
  sections.push("");

  sections.push("2. BACKGROUND & FRAMING");
  sections.push(thin);
  sections.push(
    wrap(
      `At its center, this project concerns ${topic.toLowerCase()}. The research pass ` +
        `treated the brief as a question rather than a command: what does the reader ` +
        `need to understand first, what tension makes the subject worth exploring, and ` +
        `what payoff justifies their attention? The answers below are organized so that ` +
        `each section earns the next.`
    )
  );
  sections.push("");

  sections.push("3. KEY THEMES");
  sections.push(thin);
  themes.forEach((t, i) => {
    sections.push(`  ${i + 1}. ${titleCase(t)}`);
    sections.push(
      wrap(
        `Why it matters: ${titleCase(t)} anchors one strand of "${topic}". It gives ` +
          `the piece a recurring motif to return to and a lens for judging which ` +
          `details belong.`,
        "     "
      )
    );
    sections.push("");
  });

  sections.push("4. STRUCTURED OUTLINE");
  sections.push(thin);
  const beats = [
    {
      h: "I. Opening — Establish the world",
      b: `Ground the reader in the setting and stakes of ${topic.toLowerCase()}. Introduce the central figure and the ordinary that is about to be disturbed.`,
    },
    {
      h: "II. Inciting Turn",
      b: `A discovery or disruption forces the question the whole piece will wrestle with. The comfortable assumption breaks.`,
    },
    {
      h: "III. Rising Complication",
      b: `Consequences compound. Each of the key themes (${themes
        .slice(0, 3)
        .join(", ")}) is pressure-tested as the situation escalates.`,
    },
    {
      h: "IV. Crisis / Reversal",
      b: `The protagonist confronts the hardest version of the dilemma. What seemed like the goal is revealed to have a cost.`,
    },
    {
      h: "V. Resolution",
      b: `The threads converge. The piece closes on a deliberate note — not necessarily tidy, but earned — and leaves the reader with the central idea reframed.`,
    },
  ];
  beats.forEach((s) => {
    sections.push(`  ${s.h}`);
    sections.push(wrap(s.b, "     "));
    sections.push("");
  });

  sections.push("5. NEXT STEPS & OPEN QUESTIONS");
  sections.push(thin);
  sections.push("  - Pressure-test the premise with a second reader.");
  sections.push("  - Expand Section IV; it carries the emotional weight.");
  sections.push(
    `  - Decide how literally vs. metaphorically to treat ${
      themes[0] ? titleCase(themes[0]) : "the central theme"
    }.`
  );
  sections.push("");
  sections.push(bar);
  sections.push(
    `Generated by the AI Agent Virtual Office — Robby & Wanda, ${date}.`
  );
  sections.push(bar);

  return sections.join("\n");
}

// Simple word-wrap that keeps lines readable in a plain-text file.
function wrap(text, indent = "  ", width = 76) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = indent;
  for (const w of words) {
    if ((line + w).length > width) {
      lines.push(line.replace(/\s+$/, ""));
      line = indent;
    }
    line += w + " ";
  }
  if (line.trim()) lines.push(line.replace(/\s+$/, ""));
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

const PHASE_LABEL = {
  idle: "Idle",
  research: "Researching",
  handoff: "Handing over",
  writing: "Writing",
  printing: "Printing",
  done: "Complete",
};

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function AIAgentVirtualOffice() {
  const [brief, setBrief] = useState(
    "Write a sci-fi outline about memory erasure"
  );
  const [phase, setPhase] = useState("idle"); // idle|research|handoff|writing|printing|done
  const [logs, setLogs] = useState([]);
  const [reportText, setReportText] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [paperOut, setPaperOut] = useState(false);

  // Character positions + status bubbles
  const [robby, setRobby] = useState({ ...STATIONS.lobby, status: "" });
  const [wanda, setWanda] = useState({ ...STATIONS.writing, status: "" });

  const runningRef = useRef(false);
  const logRef = useRef(null);
  const urlRef = useRef("");

  const addLog = useCallback((who, text) => {
    const time = new Date().toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setLogs((prev) => [...prev, { who, text, time }]);
  }, []);

  // Auto-scroll the log panel
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const moveRobby = (station, status) =>
    setRobby({ x: STATIONS[station].x, y: STATIONS[station].y, status });
  const moveWanda = (station, status) =>
    setWanda({ x: STATIONS[station].x, y: STATIONS[station].y, status });

  const reset = useCallback(() => {
    runningRef.current = false;
    setPhase("idle");
    setLogs([]);
    setReportText("");
    setPaperOut(false);
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    }
    setDownloadUrl("");
    setRobby({ ...STATIONS.lobby, status: "" });
    setWanda({ ...STATIONS.writing, status: "" });
  }, []);

  const run = useCallback(async () => {
    if (runningRef.current) return;
    if (!brief.trim()) {
      addLog("system", "⚠ Please enter a project brief first.");
      return;
    }
    runningRef.current = true;
    // fresh start
    setLogs([]);
    setReportText("");
    setPaperOut(false);
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    }
    setDownloadUrl("");
    setRobby({ ...STATIONS.lobby, status: "" });
    setWanda({ ...STATIONS.writing, status: "" });

    addLog("system", `📥 New brief received: "${brief.trim()}"`);
    await sleep(700);
    if (!runningRef.current) return;

    // --- Phase 1: Research ---
    setPhase("research");
    addLog("robby", "On it — heading to the Research Lab.");
    moveRobby("lobby", "To the lab! →");
    await sleep(400);
    moveRobby("research", "Walking…");
    await sleep(1700);
    if (!runningRef.current) return;
    moveRobby("research", "Searching files…");
    addLog("robby", "Searching files…");
    await sleep(900);
    const kws = extractKeywords(brief);
    addLog(
      "robby",
      `Indexing sources. Key threads: ${
        kws.length ? kws.slice(0, 4).join(", ") : "scope, context, analysis"
      }.`
    );
    await sleep(1100);
    addLog("robby", "Cross-referencing notes… synthesizing findings.");
    await sleep(1000);
    if (!runningRef.current) return;

    // --- Phase 2: Handoff ---
    setPhase("handoff");
    moveRobby("handoff", "Handing over →");
    addLog("robby", "Findings ready. Taking them to Wanda.");
    await sleep(1800);
    if (!runningRef.current) return;
    addLog("robby", "Here you go, Wanda — research package attached. 📎");
    setWanda((w) => ({ ...w, status: "Thanks, Robby!" }));
    await sleep(1100);
    moveRobby("lobby", "Back to the desk");
    setWanda((w) => ({ ...w, status: "" }));
    await sleep(300);
    if (!runningRef.current) return;

    // --- Phase 3: Writing ---
    setPhase("writing");
    moveWanda("writing", "Drafting document…");
    addLog("wanda", "Got it. Drafting document…");
    await sleep(1200);
    addLog("wanda", "Outlining structure: summary → themes → outline.");
    await sleep(1200);
    addLog("wanda", "Writing prose and tightening the language.");
    await sleep(1300);
    if (!runningRef.current) return;

    const report = generateReport(brief);
    setReportText(report);
    addLog("wanda", "Draft complete. Sending to the printer.");
    await sleep(700);
    if (!runningRef.current) return;

    // --- Phase 4: Printing ---
    setPhase("printing");
    moveWanda("printer", "To the printer →");
    await sleep(1700);
    if (!runningRef.current) return;
    moveWanda("printer", "Printing…");
    addLog("wanda", "Printing report…");
    await sleep(1200);

    // Build downloadable file
    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    urlRef.current = url;
    setDownloadUrl(url);
    setPaperOut(true);
    addLog("system", "✅ Report printed and ready to download.");
    moveWanda("writing", "Done! ✨");
    setRobby((r) => ({ ...r, status: "" }));
    setPhase("done");
    runningRef.current = false;
  }, [brief, addLog]);

  const fileName =
    (extractKeywords(brief).slice(0, 3).join("-") || "report") + "-report.txt";

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 p-4 sm:p-6 font-sans">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="mb-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-indigo-500/20 p-2 ring-1 ring-indigo-400/40">
              <Brain className="h-6 w-6 text-indigo-300" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                AI Agent Virtual Office
              </h1>
              <p className="text-xs text-slate-400">
                Watch your agents turn a brief into a finished report.
              </p>
            </div>
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300 ring-1 ring-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {PHASE_LABEL[phase]}
          </span>
        </header>

        {/* Brief input */}
        <div className="mb-5 rounded-2xl bg-slate-900 p-4 ring-1 ring-slate-800">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Project Brief
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !runningRef.current) run();
              }}
              placeholder="e.g. Write a sci-fi outline about memory erasure"
              className="flex-1 rounded-xl bg-slate-800 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none ring-1 ring-slate-700 focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                onClick={run}
                disabled={phase !== "idle" && phase !== "done"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                {phase === "done" ? "Run Again" : "Start Project"}
              </button>
              <button
                onClick={reset}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-300 ring-1 ring-slate-700 transition hover:bg-slate-700"
                title="Reset"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          {/* Office floor */}
          <div className="rounded-2xl bg-slate-900 p-4 ring-1 ring-slate-800">
            <div
              className="relative w-full overflow-hidden rounded-xl bg-slate-800/60"
              style={{
                height: 0,
                paddingBottom: "62%",
                backgroundImage:
                  "linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)",
                backgroundSize: "28px 28px",
              }}
            >
              {/* Rooms */}
              <Room
                x={2}
                y={6}
                w={26}
                h={88}
                tone="emerald"
                icon={<DoorOpen className="h-4 w-4" />}
                title="Lobby / Input Desk"
              />
              <Room
                x={50}
                y={6}
                w={48}
                h={40}
                tone="sky"
                icon={<FlaskConical className="h-4 w-4" />}
                title="Research Lab"
              />
              <Room
                x={50}
                y={54}
                w={48}
                h={40}
                tone="fuchsia"
                icon={<PenTool className="h-4 w-4" />}
                title="Writing Room"
              />

              {/* Printer station marker */}
              <div
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${STATIONS.printer.x}%`, top: `${STATIONS.printer.y + 7}%` }}
              >
                <div
                  className={`relative rounded-md bg-slate-700 p-2 ring-1 transition ${
                    paperOut ? "ring-amber-400 shadow-lg shadow-amber-500/20" : "ring-slate-600"
                  }`}
                >
                  <Printer
                    className={`h-6 w-6 ${paperOut ? "text-amber-300" : "text-slate-300"}`}
                  />
                  {/* printed paper */}
                  <div
                    className={`absolute left-1/2 top-0 h-5 w-4 -translate-x-1/2 rounded-sm bg-slate-100 transition-all duration-700 ${
                      paperOut ? "-translate-y-4 opacity-100" : "translate-y-0 opacity-0"
                    }`}
                  />
                </div>
                <span className="mt-1 text-[10px] font-medium text-slate-400">
                  Printer
                </span>
              </div>

              {/* Desks (decorative) */}
              <Desk x={STATIONS.research.x} y={STATIONS.research.y + 9} />
              <Desk x={STATIONS.writing.x} y={STATIONS.writing.y + 9} />

              {/* Characters */}
              <Character
                name="Robby"
                role="Researcher"
                color="sky"
                icon={<Search className="h-4 w-4" />}
                x={robby.x}
                y={robby.y}
                status={robby.status}
              />
              <Character
                name="Wanda"
                role="Writer"
                color="fuchsia"
                icon={<PenTool className="h-4 w-4" />}
                x={wanda.x}
                y={wanda.y}
                status={wanda.status}
              />
            </div>

            {/* Download bar */}
            <div className="mt-4 flex items-center gap-3">
              {downloadUrl ? (
                <a
                  href={downloadUrl}
                  download={fileName}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400"
                >
                  <Download className="h-4 w-4" />
                  Download Report
                </a>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-500 ring-1 ring-slate-700">
                  <FileText className="h-4 w-4" />
                  Report will appear here when printed
                </div>
              )}
              {downloadUrl && (
                <span className="text-xs text-slate-400">{fileName}</span>
              )}
            </div>
          </div>

          {/* Log panel */}
          <div className="flex flex-col rounded-2xl bg-slate-900 ring-1 ring-slate-800">
            <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
              <Terminal className="h-4 w-4 text-emerald-400" />
              <span className="text-sm font-semibold">Agent Thought Log</span>
            </div>
            <div
              ref={logRef}
              className="h-[360px] overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed lg:h-[480px]"
            >
              {logs.length === 0 ? (
                <p className="text-slate-600">
                  $ awaiting brief… press “Start Project” to begin.
                </p>
              ) : (
                logs.map((l, i) => (
                  <div key={i} className="mb-1.5 flex gap-2">
                    <span className="shrink-0 text-slate-600">{l.time}</span>
                    <span className={`shrink-0 font-bold ${logColor(l.who)}`}>
                      {logTag(l.who)}
                    </span>
                    <span className="text-slate-300">{l.text}</span>
                  </div>
                ))
              )}
            </div>
            {reportText && (
              <div className="border-t border-slate-800 p-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Document preview
                </p>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950 p-3 text-[10px] leading-snug text-slate-400 ring-1 ring-slate-800">
                  {reportText.slice(0, 600)}
                  {reportText.length > 600 ? "\n…" : ""}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Presentational sub-components
// ---------------------------------------------------------------------------
const TONES = {
  emerald: "bg-emerald-500/10 ring-emerald-400/30 text-emerald-300",
  sky: "bg-sky-500/10 ring-sky-400/30 text-sky-300",
  fuchsia: "bg-fuchsia-500/10 ring-fuchsia-400/30 text-fuchsia-300",
};

function Room({ x, y, w, h, tone, icon, title }) {
  return (
    <div
      className={`absolute rounded-xl ring-1 ${TONES[tone]}`}
      style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
    >
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold">
        {icon}
        <span>{title}</span>
      </div>
    </div>
  );
}

function Desk({ x, y }) {
  return (
    <div
      className="absolute h-3 w-10 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-slate-600/70"
      style={{ left: `${x}%`, top: `${y}%` }}
    />
  );
}

const CHAR_TONES = {
  sky: "bg-sky-500 ring-sky-300",
  fuchsia: "bg-fuchsia-500 ring-fuchsia-300",
};

function Character({ name, role, color, icon, x, y, status }) {
  return (
    <div
      className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-all duration-[1600ms] ease-in-out"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {/* status bubble */}
      {status ? (
        <div className="mb-1 max-w-[120px] whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-800 shadow">
          {status}
        </div>
      ) : null}
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-full text-white shadow-lg ring-2 ${CHAR_TONES[color]}`}
      >
        {icon}
      </div>
      <div className="mt-1 rounded bg-slate-900/80 px-1.5 py-0.5 text-center leading-tight">
        <div className="text-[10px] font-bold text-white">{name}</div>
        <div className="text-[8px] text-slate-400">{role}</div>
      </div>
    </div>
  );
}

function logTag(who) {
  switch (who) {
    case "robby":
      return "[Robby]";
    case "wanda":
      return "[Wanda]";
    default:
      return "[system]";
  }
}

function logColor(who) {
  switch (who) {
    case "robby":
      return "text-sky-400";
    case "wanda":
      return "text-fuchsia-400";
    default:
      return "text-emerald-400";
  }
}
