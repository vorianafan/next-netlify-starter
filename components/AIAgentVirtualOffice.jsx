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
 * AI AGENT VIRTUAL OFFICE — atmospheric foundation build
 * ======================================================
 * Single-file, Artifact-compatible React prototype.
 *
 * STYLING NOTE (per request): all visuals are self-contained CSS in the <style>
 * block below — no Tailwind dependency, so it renders identically anywhere.
 * Class names are semantic and `vo-`-prefixed, and the palette lives in CSS
 * custom properties (:root). Mapping to Tailwind later is mechanical:
 *   .vo-panel        -> rounded-2xl bg-[#0c0c1a]/80 ring-1 ring-purple-900/50 ...
 *   var(--cyan)      -> theme color token
 *   accent via style={{['--accent']: hex}} -> Tailwind arbitrary value
 *
 * ARCHITECTURE (unchanged from the agreed blueprint):
 *   - AGENTS registry + declarative PIPELINE, capability-based dispatch (§3)
 *   - Orchestrator state machine with abort/guards (§1)
 *   - SERVICES seam: MODE='simulated' local; MODE='live' POSTs /api/* (§4)
 *   - Typed LOG events with visual grammar (§5)
 *   - Personalities in each agent's `voice` map (§6)
 *   - Streamed Markdown output in a retro report box (§7)
 */

// ===========================================================================
// CONFIG
// ===========================================================================
const MODE = "simulated"; // 'simulated' | 'live'  — see the /api/* routes in chat
const API_BASE = "/api";

const STATIONS = {
  lobby: { x: 11, y: 50, label: "LOBBY" },
  research: { x: 70, y: 25, label: "RESEARCH_LAB" },
  writing: { x: 62, y: 74, label: "WRITING_ROOM" },
  printer: { x: 90, y: 74, label: "PRINTER" },
};

// --- Agent registry (add "Devon the Developer" = one more object) ---------
const AGENTS = {
  robby: {
    id: "robby",
    name: "Robby",
    role: "Researcher",
    capabilities: ["research"],
    home: "lobby",
    accent: "#22d3ee", // cyan
    icon: Search,
    voice: {
      start: () => "Query received. Parsing scope.",
      working: (kw) =>
        `Indexing corpus. Threads: ${kw.slice(0, 3).join(", ") || "n/a"}.`,
      tool: (kw) => ({
        call: `web_search("${kw[0] || "topic"}")`,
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
    accent: "#d946ef", // fuchsia
    icon: PenTool,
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
  { id: "research", requires: "research", station: "research", taskState: "RESEARCHING" },
  { id: "write", requires: "write", station: "writing", taskState: "DRAFTING" },
  { id: "print", requires: "print", station: "printer", taskState: "PRINTING" },
];

const assignAgent = (capability) =>
  Object.values(AGENTS).find((a) => a.capabilities.includes(capability));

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
    ["I. Opening — Establish the World", `Ground the reader in the setting and stakes of ${topic.toLowerCase()}. Introduce the central figure and the ordinary calm about to be disturbed.`],
    ["II. The Inciting Turn", `A discovery or disruption forces the question the whole piece will wrestle with. The comfortable assumption breaks.`],
    ["III. Rising Complication", `Consequences compound. Each key theme — ${themes.slice(0, 3).join(", ")} — is pressure-tested as the situation escalates.`],
    ["IV. Crisis / Reversal", `The protagonist confronts the hardest version of the dilemma. What looked like the goal is revealed to carry a cost.`],
    ["V. Resolution", `The threads converge on a deliberate note — not tidy, but earned — leaving the central idea reframed.`],
  ];
  return [
    `# ${topic}`,
    "",
    `> **Brief:** "${clean}"  `,
    `> Researched by **Robby** · Drafted by **Wanda** · ${date}`,
    "",
    `## Executive Summary`,
    `This document develops *"${topic}"* into a coherent, structured treatment. Robby gathered the source material and surfaced the core threads — *${themes.slice(0, 3).join(", ")}* — which Wanda shaped into the narrative and outline below. The aim is a draft that is immediately usable.`,
    "",
    `## Background & Framing`,
    `At its center this project concerns ${topic.toLowerCase()}. The research pass treated the brief as a *question* rather than a command: what must the reader understand first, what tension makes it worth exploring, and what payoff justifies their attention?`,
    "",
    `## Key Themes`,
    ...themes.map((t) => `- **${titleCase(t)}** — anchors one strand of "${topic}", giving the piece a motif to return to.`),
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
// SERVICE LAYER (§4) — seam between agents and the outside world.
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

  write: async ({ brief }, { signal, onToken }) => {
    if (MODE === "live") {
      // Live route streams text/plain Markdown chunks; read incrementally.
      const r = await fetch(`${API_BASE}/write`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
        signal,
      });
      if (!r.ok || !r.body) throw new Error(`write ${r.status}`);
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        onToken?.(acc);
      }
      return { type: "Draft", markdown: acc };
    }
    const md = generateMarkdown(brief);
    const lines = md.split("\n");
    let acc = "";
    for (const line of lines) {
      acc += line + "\n";
      onToken?.(acc);
      await sleep(70, signal);
    }
    return { type: "Draft", markdown: md };
  },

  print: async ({ markdown }, { signal }) => {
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
    return { type: "Document", url: URL.createObjectURL(blob) };
  },
};

// ===========================================================================
// STYLES — self-contained, atmospheric, Tailwind-mappable
// ===========================================================================
const STYLES = `
:root{
  --bg:#06060f; --bg2:#0a0a16; --panel:rgba(12,12,26,.82);
  --line:rgba(168,85,247,.45); --line-soft:rgba(168,85,247,.10);
  --purple:#a855f7; --cyan:#22d3ee; --fuchsia:#d946ef;
  --emerald:#34d399; --amber:#fbbf24; --rose:#fb7185;
  --ink:#e5e7f0; --ink-dim:#8b8ba7; --ink-faint:#52526b;
  --ring:rgba(168,85,247,.30);
  --font:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
  --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;
}
@keyframes vo-grid-pulse{0%,100%{opacity:.55}50%{opacity:.85}}
@keyframes vo-flicker{0%,19%,21%,55%,57%,100%{opacity:.05}20%,56%{opacity:.10}}
@keyframes vo-scan{0%{background-position:0 0}100%{background-position:0 100%}}
@keyframes vo-mote{0%{transform:translateY(0) translateX(0);opacity:0}
  10%{opacity:.6}90%{opacity:.5}100%{transform:translateY(-60px) translateX(14px);opacity:0}}
@keyframes vo-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes vo-dash{to{stroke-dashoffset:-8}}
@keyframes vo-blink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes vo-dot{0%,100%{opacity:.4;transform:scale(.85)}50%{opacity:1;transform:scale(1.1)}}
@keyframes vo-bg-drift{0%,100%{opacity:.5}50%{opacity:.8}}

.vo-app{min-height:100vh;width:100%;background:var(--bg);color:var(--ink);
  font-family:var(--font);padding:24px;box-sizing:border-box;position:relative;overflow:hidden}
.vo-ambient{position:fixed;inset:0;pointer-events:none;animation:vo-bg-drift 12s ease-in-out infinite;
  background:radial-gradient(900px 520px at 72% -5%,rgba(168,85,247,.13),transparent 60%),
             radial-gradient(720px 520px at -5% 105%,rgba(34,211,238,.10),transparent 60%)}
.vo-wrap{position:relative;max-width:1180px;margin:0 auto}

.vo-header{display:flex;align-items:center;gap:12px;margin-bottom:20px;flex-wrap:wrap}
.vo-logo{display:grid;place-items:center;padding:9px;border-radius:13px;
  background:rgba(168,85,247,.14);box-shadow:0 0 26px rgba(168,85,247,.28);
  border:1px solid rgba(168,85,247,.40)}
.vo-title{font-family:var(--mono);font-weight:800;font-size:22px;letter-spacing:.04em;
  color:#efe6ff;margin:0;text-shadow:0 0 18px rgba(168,85,247,.5)}
.vo-sub{font-family:var(--mono);font-size:11px;color:rgba(196,181,253,.6);margin:2px 0 0}
.vo-badge{margin-left:auto;display:inline-flex;align-items:center;gap:6px;padding:5px 13px;
  border-radius:999px;font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:.08em;
  border:1px solid var(--ring);background:rgba(168,85,247,.10);color:#ddd0ff}
.vo-badge[data-tone=COMPLETE]{border-color:rgba(52,211,153,.4);background:rgba(52,211,153,.1);color:#9af0d0}
.vo-badge[data-tone=FAILED]{border-color:rgba(251,113,133,.4);background:rgba(251,113,133,.1);color:#ffb3bf}
.vo-badge[data-tone=CANCELLED]{border-color:rgba(251,191,36,.4);background:rgba(251,191,36,.1);color:#ffe09a}
.vo-badge[data-tone=idle]{border-color:rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#c9c9da}

.vo-panel{border-radius:16px;background:var(--panel);border:1px solid rgba(168,85,247,.22);
  backdrop-filter:blur(8px)}
.vo-pad{padding:16px}

.vo-label{display:block;font-family:var(--mono);font-size:10px;font-weight:700;
  text-transform:uppercase;letter-spacing:.2em;color:rgba(196,181,253,.7);margin-bottom:9px}
.vo-briefrow{display:flex;gap:12px;flex-wrap:wrap}
.vo-input{flex:1;min-width:240px;border-radius:12px;background:rgba(0,0,0,.5);
  border:1px solid rgba(168,85,247,.35);padding:13px 16px;font-family:var(--mono);
  font-size:14px;color:#aef0ff;outline:none;transition:border-color .2s,box-shadow .2s}
.vo-input::placeholder{color:#52526b}
.vo-input:focus{border-color:var(--purple);box-shadow:0 0 0 3px rgba(168,85,247,.25)}
.vo-btns{display:flex;gap:8px}
.vo-btn{display:inline-flex;align-items:center;gap:8px;border:none;cursor:pointer;
  border-radius:12px;padding:0 20px;height:46px;font-size:14px;font-weight:700;
  font-family:var(--font);transition:filter .15s,transform .1s}
.vo-btn:active{transform:translateY(1px)}
.vo-btn-primary{background:var(--purple);color:#fff;box-shadow:0 0 22px rgba(168,85,247,.5)}
.vo-btn-primary:hover{filter:brightness(1.12)}
.vo-btn-stop{background:#e11d48;color:#fff}
.vo-btn-stop:hover{filter:brightness(1.12)}
.vo-btn-ghost{background:rgba(255,255,255,.05);color:#cfcfe0;border:1px solid rgba(255,255,255,.1);padding:0 14px}
.vo-btn-ghost:hover{background:rgba(255,255,255,.1)}

.vo-grid2{display:grid;grid-template-columns:1.55fr 1fr;gap:20px;margin-top:20px}
@media(max-width:880px){.vo-grid2{grid-template-columns:1fr}}

/* ----- office floor ----- */
.vo-floor{position:relative;width:100%;padding-bottom:62%;height:0;border-radius:13px;
  overflow:hidden;background:#06060f;border:1px solid rgba(168,85,247,.30)}
.vo-floorgrid{position:absolute;inset:0;animation:vo-grid-pulse 6s ease-in-out infinite;
  background-image:linear-gradient(var(--line-soft) 1px,transparent 1px),
                   linear-gradient(90deg,var(--line-soft) 1px,transparent 1px);
  background-size:30px 30px;
  -webkit-mask-image:radial-gradient(120% 92% at 50% 30%,#000 52%,transparent 100%);
  mask-image:radial-gradient(120% 92% at 50% 30%,#000 52%,transparent 100%)}
.vo-vignette{position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(130% 110% at 50% 40%,transparent 55%,rgba(0,0,0,.65) 100%)}
.vo-scan{position:absolute;inset:0;pointer-events:none;opacity:.08;mix-blend-mode:overlay;
  background:repeating-linear-gradient(0deg,#fff 0,#fff 1px,transparent 1px,transparent 3px);
  background-size:100% 4px;animation:vo-scan 8s linear infinite}
.vo-crt{position:absolute;inset:0;pointer-events:none;background:#a855f7;
  animation:vo-flicker 7s steps(1) infinite;mix-blend-mode:overlay}
.vo-mote{position:absolute;width:3px;height:3px;border-radius:50%;background:var(--cyan);
  box-shadow:0 0 6px var(--cyan);pointer-events:none}
.vo-paths{position:absolute;inset:0;width:100%;height:100%}

.vo-room{position:absolute;border-radius:12px;border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);
  background:color-mix(in srgb,var(--accent) 7%,transparent);transition:box-shadow .5s}
.vo-room[data-active=true]{box-shadow:0 0 32px color-mix(in srgb,var(--accent) 40%,transparent),
  inset 0 0 30px color-mix(in srgb,var(--accent) 22%,transparent)}
.vo-room-h{display:flex;align-items:center;gap:6px;padding:7px 10px;font-family:var(--mono);
  font-size:10px;font-weight:700;letter-spacing:.1em;color:var(--accent)}
.vo-desk{position:absolute;width:46px;height:10px;border-radius:3px;
  background:rgba(196,181,253,.16);border:1px solid rgba(168,85,247,.25);
  transform:translate(-50%,-50%)}

.vo-printer{position:absolute;display:flex;flex-direction:column;align-items:center;
  transform:translate(-50%,-50%)}
.vo-printer-box{position:relative;border-radius:7px;background:#1c1c2e;padding:8px;
  border:1px solid rgba(168,85,247,.4);transition:box-shadow .4s,border-color .4s}
.vo-printer-box[data-out=true]{border-color:var(--amber);box-shadow:0 0 22px rgba(251,191,36,.55)}
.vo-paper{position:absolute;left:50%;top:0;width:15px;height:19px;border-radius:2px;
  background:#f1f1f7;transform:translateX(-50%);transition:transform .7s,opacity .7s;opacity:0}
.vo-paper[data-out=true]{transform:translate(-50%,-17px);opacity:1}
.vo-printer-cap{margin-top:5px;font-family:var(--mono);font-size:9px;letter-spacing:.15em;color:rgba(196,181,253,.5)}

.vo-agent{position:absolute;z-index:10;display:flex;flex-direction:column;align-items:center;
  transform:translate(-50%,-50%)}
.vo-agent[data-moving=true] .vo-agent-puck{animation:vo-bob .6s ease-in-out infinite}
.vo-bubble{margin-bottom:5px;max-width:160px;white-space:nowrap;border-radius:7px;
  background:#f1f1f7;color:#16161f;padding:2px 8px;font-size:10px;font-weight:700;
  box-shadow:0 3px 10px rgba(0,0,0,.5)}
.vo-agent-puck{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;
  color:#fff;background:var(--accent);transition:box-shadow .3s;
  box-shadow:0 0 8px color-mix(in srgb,var(--accent) 70%,transparent)}
.vo-agent[data-lit=true] .vo-agent-puck{box-shadow:0 0 22px var(--accent),0 0 7px var(--accent)}
.vo-nametag{margin-top:5px;border-radius:5px;background:rgba(0,0,0,.72);
  border:1px solid rgba(255,255,255,.1);padding:2px 7px;text-align:center;font-family:var(--mono);line-height:1.2}
.vo-nametag b{display:block;font-size:10px;color:#fff}
.vo-nametag span{font-size:8px;color:var(--accent)}

.vo-dlbar{display:flex;align-items:center;gap:12px;margin-top:16px}
.vo-dl{display:inline-flex;align-items:center;gap:8px;border-radius:12px;background:var(--emerald);
  color:#04130c;font-weight:700;font-size:14px;text-decoration:none;padding:10px 16px;
  box-shadow:0 0 20px rgba(52,211,153,.4)}
.vo-dl:hover{filter:brightness(1.08)}
.vo-dl-stub{display:inline-flex;align-items:center;gap:8px;border-radius:12px;
  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);
  color:#52526b;font-size:14px;padding:10px 16px}
.vo-fname{font-family:var(--mono);font-size:12px;color:rgba(196,181,253,.6)}

/* ----- log + report ----- */
.vo-rightcol{display:flex;flex-direction:column;gap:20px}
.vo-panelhead{display:flex;align-items:center;gap:8px;padding:12px 16px;
  border-bottom:1px solid rgba(168,85,247,.25)}
.vo-panelhead b{font-family:var(--mono);font-size:14px;font-weight:700;letter-spacing:.03em}
.vo-live{margin-left:auto;width:8px;height:8px;border-radius:50%;background:var(--emerald);
  box-shadow:0 0 8px var(--emerald);animation:vo-dot 1.1s ease-in-out infinite}
.vo-streamtag{margin-left:auto;font-family:var(--mono);font-size:10px;color:rgba(232,121,249,.85)}

.vo-log{position:relative;height:300px;overflow-y:auto;padding:12px 16px;
  font-family:var(--mono);font-size:12px;line-height:1.55}
.vo-log .vo-scan{opacity:.05}
.vo-logempty{color:#52526b}
.vo-caret{animation:vo-blink 1s steps(1) infinite}
.vo-line{display:flex;gap:8px;margin-bottom:6px}
.vo-ts{flex:none;color:#3d3d52}
.vo-tag{flex:none;font-weight:800}
.vo-thought{font-style:italic;color:#7a7a96}
.vo-action{color:#dcdce8}
.vo-sys{color:rgba(52,211,153,.92)}
.vo-err{display:flex;align-items:center;gap:4px;color:var(--amber)}
.vo-handoff{display:flex;align-items:center;gap:8px;margin:8px 0}
.vo-handoff .vo-rule{height:1px;flex:1;background:linear-gradient(90deg,rgba(34,211,238,.6),rgba(217,70,239,.6))}
.vo-handoff .vo-rule.rev{background:linear-gradient(90deg,rgba(217,70,239,.6),rgba(34,211,238,.6))}
.vo-handoff .vo-htxt{display:flex;align-items:center;gap:4px;font-size:10px;text-transform:uppercase;
  letter-spacing:.18em;color:rgba(196,181,253,.8)}
.vo-handoff .vo-hsay{font-style:italic;color:rgba(232,121,249,.8)}
.vo-tool{margin:0 0 6px 56px;border-left:2px solid rgba(34,211,238,.4);
  background:rgba(34,211,238,.05);border-radius:0 4px 4px 0;padding:3px 8px}
.vo-tool>summary{display:flex;align-items:center;gap:6px;cursor:pointer;list-style:none;color:rgba(125,211,252,.95)}
.vo-tool>summary::-webkit-details-marker{display:none}
.vo-tool .vo-chev{margin-left:auto;transition:transform .2s}
.vo-tool[open] .vo-chev{transform:rotate(90deg)}
.vo-tool-args{margin-top:4px;padding-left:18px;color:#52526b}
.vo-toolres{margin:0 0 6px 56px;display:flex;align-items:flex-start;gap:6px;color:rgba(52,211,153,.8)}

.vo-report{display:flex;flex-direction:column;min-height:180px}
.vo-report-body{max-height:260px;overflow-y:auto;padding:16px 20px}
.vo-md{font-family:var(--mono);font-size:12px;line-height:1.6;color:#cfcfe0}
.vo-md h1{margin:0 0 8px;padding-bottom:5px;font-size:16px;font-weight:800;letter-spacing:.02em;
  color:#e2d4ff;border-bottom:1px solid rgba(126,34,206,.5)}
.vo-md h2{margin:12px 0 4px;font-size:14px;font-weight:700;color:var(--cyan)}
.vo-md h3{margin:8px 0 4px;font-size:13px;font-weight:700;color:var(--fuchsia)}
.vo-md p{margin:0 0 5px;color:rgba(207,207,224,.9)}
.vo-md blockquote{margin:4px 0;padding-left:9px;border-left:2px solid rgba(168,85,247,.5);
  font-style:italic;font-size:11px;color:#8b8ba7}
.vo-md ul{margin:4px 0;padding:0;list-style:none}
.vo-md li{display:flex;gap:6px;margin:2px 0}
.vo-md li::before{content:"›";color:var(--purple)}
.vo-md hr{margin:9px 0;border:none;border-top:1px solid rgba(126,34,206,.4)}
.vo-md strong{color:#f0c8ff;font-weight:700}
.vo-md em{color:#a9eeff;font-style:italic}
.vo-md code{background:rgba(0,0,0,.5);border-radius:3px;padding:0 4px;color:var(--emerald)}
.vo-md-stub{font-family:var(--mono);font-size:12px;color:#52526b}
.vo-md-caret{color:var(--fuchsia);animation:vo-blink 1s steps(1) infinite}

::-webkit-scrollbar{width:8px;height:8px}
::-webkit-scrollbar-thumb{background:rgba(168,85,247,.3);border-radius:4px}
::-webkit-scrollbar-track{background:transparent}
`;

// ===========================================================================
// MAIN COMPONENT
// ===========================================================================
export default function AIAgentVirtualOffice() {
  const [brief, setBrief] = useState("Write a sci-fi outline about memory erasure");
  const [phase, setPhase] = useState("idle");
  const [logs, setLogs] = useState([]);
  const [markdown, setMarkdown] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [activePath, setActivePath] = useState(null);
  const [paperOut, setPaperOut] = useState(false);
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

  // drifting dust motes (generated once)
  const motes = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: 40 + Math.random() * 60,
        dur: 7 + Math.random() * 8,
        delay: Math.random() * 8,
        hue: Math.random() > 0.5 ? "var(--cyan)" : "var(--fuchsia)",
      })),
    []
  );

  const log = useCallback((agentId, level, content, payload) => {
    const ts = new Date().toLocaleTimeString([], {
      hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    setLogs((p) => [...p, { id: logId.current++, agentId, level, content, payload, ts }]);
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
      const res = await services.write(artifact, { ...opts, onToken: setMarkdown });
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

  const run = useCallback(async () => {
    if (runningRef.current) return;
    if (!brief.trim()) { log("system", "error", "No brief provided. Enter one to begin."); return; }
    runningRef.current = true;
    abortRef.current = new AbortController();
    setLogs([]); setMarkdown(""); setPaperOut(false);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = ""; setDocUrl("");
    setRobby(spawn("robby")); setWanda(spawn("wanda"));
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

        if (prevAgent && prevAgent.id !== agent.id) {
          setPhase("HANDOFF");
          setActivePath(`${prevAgent.home}-${agent.home}`);
          log(prevAgent.id, "action", prevAgent.voice.done?.());
          await walkTo(prevAgent.id, agent.home, "Handing over →");
          if (!runningRef.current) return;
          log(prevAgent.id, "handoff", prevAgent.voice.handoff?.(kw));
          setStatus(agent.id, "Receiving 📎");
          await sleep(900, abortRef.current.signal);
          walkTo(prevAgent.id, prevAgent.home, "");
          setStatus(prevAgent.id, "", false);
        }

        setPhase(stage.taskState);
        setActivePath(`${agent.home}-${stage.station}`);
        const at = posRef.current[agent.id];
        if (at.x !== STATIONS[stage.station].x || at.y !== STATIONS[stage.station].y) {
          await walkTo(agent.id, stage.station, "Walking…");
        }
        if (!runningRef.current) return;

        artifact = await doStage(stage, agent, artifact, kw);
        if (!runningRef.current) return;
        prevAgent = agent;
      }

      urlRef.current = artifact.url;
      setDocUrl(artifact.url);
      setPaperOut(true);
      setStatus("wanda", "Done! ✨");
      log("system", "system", "Report printed. Ready to download.");
      setPhase("COMPLETE");
      setActivePath(null);
    } catch (e) {
      if (e.name === "AbortError") { setPhase("CANCELLED"); log("system", "system", "Run cancelled."); }
      else { setPhase("FAILED"); log("system", "error", `Pipeline failed: ${e.message}`); }
    } finally {
      runningRef.current = false;
    }
  }, [brief, log, walkTo]);

  const cancel = useCallback(() => { abortRef.current?.abort(); runningRef.current = false; }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort(); runningRef.current = false;
    setPhase("idle"); setLogs([]); setMarkdown(""); setPaperOut(false); setActivePath(null);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = ""; setDocUrl("");
    setRobby(spawn("robby")); setWanda(spawn("wanda"));
    posRef.current = {
      robby: { ...STATIONS[AGENTS.robby.home] },
      wanda: { ...STATIONS[AGENTS.wanda.home] },
    };
  }, []);

  const busy = !["idle", "COMPLETE", "CANCELLED", "FAILED"].includes(phase);
  const fileName = (extractKeywords(brief).slice(0, 3).join("-") || "report") + ".md";
  const badgeTone = ["COMPLETE", "FAILED", "CANCELLED", "idle"].includes(phase) ? phase : "run";

  return (
    <div className="vo-app">
      <style>{STYLES}</style>
      <div className="vo-ambient" />
      <div className="vo-wrap">
        {/* Header */}
        <header className="vo-header">
          <div className="vo-logo"><Brain size={24} color="#d8b4fe" /></div>
          <div>
            <h1 className="vo-title">AI&nbsp;AGENT&nbsp;VIRTUAL&nbsp;OFFICE</h1>
            <p className="vo-sub">after-hours · the agents are still working · MODE={MODE}</p>
          </div>
          <span className="vo-badge" data-tone={badgeTone}>
            <Sparkles size={13} /> {PHASE_LABEL[phase] || phase}
          </span>
        </header>

        {/* Brief input */}
        <div className="vo-panel vo-pad">
          <label className="vo-label">▌ Project Brief</label>
          <div className="vo-briefrow">
            <input
              className="vo-input"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !busy && run()}
              placeholder="e.g. Write a sci-fi outline about memory erasure"
            />
            <div className="vo-btns">
              {busy ? (
                <button className="vo-btn vo-btn-stop" onClick={cancel}><Square size={16} /> Stop</button>
              ) : (
                <button className="vo-btn vo-btn-primary" onClick={run}>
                  <Play size={16} />
                  {["COMPLETE", "FAILED", "CANCELLED"].includes(phase) ? "Run Again" : "Start Project"}
                </button>
              )}
              <button className="vo-btn vo-btn-ghost" onClick={reset} title="Reset"><RotateCcw size={16} /></button>
            </div>
          </div>
        </div>

        <div className="vo-grid2">
          {/* OFFICE FLOOR */}
          <div className="vo-panel vo-pad">
            <div className="vo-floor">
              <div className="vo-floorgrid" />

              {motes.map((m) => (
                <span key={m.id} className="vo-mote"
                  style={{
                    left: `${m.left}%`, top: `${m.top}%`, background: m.hue,
                    boxShadow: `0 0 6px ${m.hue}`,
                    animation: `vo-mote ${m.dur}s ease-in-out ${m.delay}s infinite`,
                  }} />
              ))}

              {/* corridor paths */}
              <svg className="vo-paths" viewBox="0 0 100 100" preserveAspectRatio="none">
                {[["lobby", "research"], ["research", "writing"], ["writing", "printer"]].map(([a, b]) => {
                  const on = activePath === `${a}-${b}` || activePath === `${b}-${a}`;
                  return (
                    <line key={a + b}
                      x1={STATIONS[a].x} y1={STATIONS[a].y} x2={STATIONS[b].x} y2={STATIONS[b].y}
                      stroke={on ? "rgba(34,211,238,.95)" : "rgba(168,85,247,.18)"}
                      strokeWidth={on ? 0.7 : 0.4} strokeDasharray="2 2"
                      style={on ? { filter: "drop-shadow(0 0 3px rgba(34,211,238,.9))", animation: "vo-dash .5s linear infinite" } : undefined} />
                  );
                })}
              </svg>

              {/* rooms */}
              <Room x={2} y={6} w={26} h={88} accent="#34d399" icon={DoorOpen} title="LOBBY / INPUT" active={false} />
              <Room x={49} y={6} w={49} h={40} accent="#22d3ee" icon={FlaskConical} title="RESEARCH_LAB" active={phase === "RESEARCHING"} />
              <Room x={49} y={54} w={49} h={40} accent="#d946ef" icon={PenTool} title="WRITING_ROOM" active={phase === "DRAFTING"} />

              <span className="vo-desk" style={{ left: `${STATIONS.research.x}%`, top: `${STATIONS.research.y + 10}%` }} />
              <span className="vo-desk" style={{ left: `${STATIONS.writing.x}%`, top: `${STATIONS.writing.y + 10}%` }} />

              {/* printer */}
              <div className="vo-printer" style={{ left: `${STATIONS.printer.x}%`, top: `${STATIONS.printer.y + 8}%` }}>
                <div className="vo-printer-box" data-out={paperOut}>
                  <Printer size={24} color={paperOut ? "#fcd34d" : "rgba(196,181,253,.7)"} />
                  <span className="vo-paper" data-out={paperOut} />
                </div>
                <span className="vo-printer-cap">PRINTER</span>
              </div>

              {/* agents */}
              {[["robby", robby], ["wanda", wanda]].map(([id, st]) => (
                <Avatar key={id} agent={AGENTS[id]} state={st} />
              ))}

              <div className="vo-vignette" />
              <div className="vo-scan" />
              <div className="vo-crt" />
            </div>

            {/* download bar */}
            <div className="vo-dlbar">
              {docUrl ? (
                <a className="vo-dl" href={docUrl} download={fileName}><Download size={16} /> Download Report</a>
              ) : (
                <div className="vo-dl-stub"><FileText size={16} /> Report appears here when printed</div>
              )}
              {docUrl && <span className="vo-fname">{fileName}</span>}
            </div>
          </div>

          {/* LOG + REPORT */}
          <div className="vo-rightcol">
            <div className="vo-panel">
              <div className="vo-panelhead">
                <Terminal size={16} color="#34d399" />
                <b style={{ color: "#a7f3d0" }}>agent_thought_log</b>
                {busy && <span className="vo-live" />}
              </div>
              <div className="vo-log" ref={logRef}>
                <div className="vo-scan" />
                {logs.length === 0 ? (
                  <p className="vo-logempty">$ awaiting brief… press “Start Project”.<span className="vo-caret">▌</span></p>
                ) : (
                  logs.map((l) => <LogLine key={l.id} entry={l} />)
                )}
              </div>
            </div>

            <div className="vo-panel vo-report">
              <div className="vo-panelhead">
                <FileText size={16} color="#d8b4fe" />
                <b style={{ color: "#e2d4ff" }}>report.md</b>
                {busy && phase === "DRAFTING" && <span className="vo-streamtag">streaming…</span>}
              </div>
              <div className="vo-report-body">
                {markdown ? (
                  <Markdown source={markdown} streaming={phase === "DRAFTING"} />
                ) : (
                  <p className="vo-md-stub">// Wanda's draft will materialize here, line by line.</p>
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
  const s = STATIONS[AGENTS[id].home];
  return { x: s.x, y: s.y, dur: 800, moving: false, active: false, status: "" };
}

function Room({ x, y, w, h, accent, icon: Icon, title, active }) {
  return (
    <div className="vo-room" data-active={active}
      style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, ["--accent"]: accent }}>
      <div className="vo-room-h"><Icon size={14} /> {title}</div>
    </div>
  );
}

function Avatar({ agent, state }) {
  const Icon = agent.icon;
  const lit = state.active || state.moving;
  return (
    <div className="vo-agent" data-moving={state.moving} data-lit={lit}
      style={{
        left: `${state.x}%`, top: `${state.y}%`, ["--accent"]: agent.accent,
        transition: `left ${state.dur}ms ease-in-out, top ${state.dur}ms ease-in-out`,
      }}>
      {state.status ? <div className="vo-bubble">{state.status}</div> : null}
      <div className="vo-agent-puck"><Icon size={16} /></div>
      <div className="vo-nametag"><b>{agent.name}</b><span>{agent.role}</span></div>
    </div>
  );
}

const tag = (id) => (id === "robby" ? "[robby]" : id === "wanda" ? "[wanda]" : "[system]");
const tagColor = (id) => (id === "robby" ? "var(--cyan)" : id === "wanda" ? "var(--fuchsia)" : "var(--emerald)");

function LogLine({ entry }) {
  const { agentId, level, content, ts } = entry;
  const color = tagColor(agentId);

  if (level === "handoff")
    return (
      <div className="vo-handoff">
        <span className="vo-rule" /><span className="vo-htxt"><ArrowLeftRight size={12} /> handoff</span>
        <span className="vo-rule rev" /><span className="vo-hsay">{content}</span>
      </div>
    );
  if (level === "tool_call")
    return (
      <details className="vo-tool">
        <summary><Wrench size={12} /> <span>{content}</span><ChevronRight size={12} className="vo-chev" /></summary>
        <div className="vo-tool-args">args resolved · executing query…</div>
      </details>
    );
  if (level === "tool_result")
    return <div className="vo-toolres"><CornerDownRight size={12} style={{ marginTop: 2, flex: "none" }} /> <span>{content}</span></div>;

  const Row = ({ children }) => (
    <div className="vo-line">
      <span className="vo-ts">{ts}</span>
      <span className="vo-tag" style={{ color }}>{tag(agentId)}</span>
      {children}
    </div>
  );
  if (level === "thought") return <Row><span className="vo-thought">“{content}”</span></Row>;
  if (level === "error") return <Row><span className="vo-err"><AlertTriangle size={12} /> {content}</span></Row>;
  if (level === "system") return <Row><span className="vo-sys">{content}</span></Row>;
  return <Row><span className="vo-action"><span style={{ color }}>▸ </span>{content}</span></Row>;
}

// ----- tiny Markdown renderer (no deps) -----
function parseInline(text, k) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).filter(Boolean).map((p, i) => {
    const key = `${k}-${i}`;
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={key}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*")) return <em key={key}>{p.slice(1, -1)}</em>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={key}>{p.slice(1, -1)}</code>;
    return <span key={key}>{p}</span>;
  });
}

function Markdown({ source, streaming }) {
  const blocks = useMemo(() => {
    const out = [];
    let list = null;
    source.split("\n").forEach((raw, i) => {
      const line = raw.replace(/\s+$/, "");
      if (/^- /.test(line)) { (list = list || []).push(line.slice(2)); return; }
      if (list) { out.push({ t: "ul", items: list, i }); list = null; }
      if (line === "") out.push({ t: "sp", i });
      else if (line === "---") out.push({ t: "hr", i });
      else if (/^### /.test(line)) out.push({ t: "h3", c: line.slice(4), i });
      else if (/^## /.test(line)) out.push({ t: "h2", c: line.slice(3), i });
      else if (/^# /.test(line)) out.push({ t: "h1", c: line.slice(2), i });
      else if (/^> /.test(line)) out.push({ t: "q", c: line.slice(2), i });
      else out.push({ t: "p", c: line, i });
    });
    if (list) out.push({ t: "ul", items: list, i: 9999 });
    return out;
  }, [source]);

  return (
    <div className="vo-md">
      {blocks.map((b) => {
        switch (b.t) {
          case "h1": return <h1 key={b.i}>{parseInline(b.c, b.i)}</h1>;
          case "h2": return <h2 key={b.i}>▌ {parseInline(b.c, b.i)}</h2>;
          case "h3": return <h3 key={b.i}>{parseInline(b.c, b.i)}</h3>;
          case "q": return <blockquote key={b.i}>{parseInline(b.c, b.i)}</blockquote>;
          case "ul": return <ul key={b.i}>{b.items.map((it, j) => <li key={j}><span>{parseInline(it, `${b.i}-${j}`)}</span></li>)}</ul>;
          case "hr": return <hr key={b.i} />;
          case "sp": return <div key={b.i} style={{ height: 8 }} />;
          default: return <p key={b.i}>{parseInline(b.c, b.i)}</p>;
        }
      })}
      {streaming && <span className="vo-md-caret">▌</span>}
    </div>
  );
}
