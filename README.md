# Animated Flow Diagram

An agent skill that turns a described flow into an **animated diagram**:
colour-coded nodes, curved edges with flowing dashes, glowing packets
travelling along the edges, and each node lighting up in sequence.

Works with Claude Code, Codex, and any agent that reads `SKILL.md` skills.
The diagram itself is defined by a small JSON spec, rendered either as a
single self-contained HTML file (default) or as a React + TypeScript
component.

![Animated flow diagram demo](docs/demo.svg)

![Layouts: loop, linear, branch, hub](https://img.shields.io/badge/layouts-loop%20%C2%B7%20linear%20%C2%B7%20branch%20%C2%B7%20hub-blue)

## Install

**Any agent (Claude Code, Codex, Cursor, …) — one command:**

```sh
npx skills add erichaick/animated-flow-diagram
```

**Claude Code plugin:**

```sh
/plugin marketplace add erichaick/animated-flow-diagram
/plugin install animated-flow-diagram@erichaick
```

**Manual:**

```sh
git clone https://github.com/erichaick/animated-flow-diagram /tmp/animated-flow-diagram
cp -r /tmp/animated-flow-diagram/skills/animated-flow-diagram ~/.claude/skills/   # Claude Code
cp -r /tmp/animated-flow-diagram/skills/animated-flow-diagram ~/.agents/skills/   # Codex
```

Or copy `skills/animated-flow-diagram/` into a project's `.claude/skills/`
(Claude Code) or `.agents/skills/` (Codex) to share it with your team via
the repo.

**Live demo:** open `examples/sdlc-loop.html` in a browser, or see the
[hosted demo](https://erichaick.github.io/animated-flow-diagram/).

## Gallery

Ready-made presets in [`examples/`](examples/) — open the HTML to play
with each one, or ask your agent to adapt the JSON:

| Preset | Layout | Shows |
| --- | --- | --- |
| [AI-native SDLC loop](examples/sdlc-loop.html) | loop | Agent workflow with human gate + monitor |
| [Deploy pipeline](examples/deploy-pipeline.json) | linear | Merge → production with approval |
| [RAG pipeline](examples/rag-pipeline.html) | branch | Retrieval-augmented generation |
| [Microservices](examples/microservices.html) | hub | API gateway request flow |
| [Incident response](examples/incident-response.html) | loop | Detect → harden cycle |

Already have a Mermaid flowchart? Paste it to your agent and ask for the
animated version — the skill converts it, and the **Mermaid** button
exports back.

## Use

Ask your agent for a diagram in plain language:

> Draw an animated flow diagram of our deploy pipeline: merge → build →
> test → staging → approval → production → monitor.

> Visualise this agent loop as an animated diagram, with a human gate
> before release and a monitor that loops back to planning.

> Make a React component version of this workflow diagram.

The agent writes a JSON spec, renders it, and hands you:

- **`<name>.html`** — one self-contained file, no dependencies, works
  offline. Includes play/pause, step, speed, dark/light theme, a 9:16
  record mode for screen-recording vertical video, and one-click export:
  **PNG** and **SVG** snapshots for docs/slides, and **Mermaid** source
  (copied to clipboard) for wikis and READMEs, and **Video** — records
  one full loop to WebM (MP4 on Safari) for Reels, X, and slides.
- **`<name>.json`** — the spec. Hand-edit it and ask the agent to
  re-render, or tweak colours/labels yourself.
- **React + TypeScript** (on request) — `assets/react/AnimatedFlowDiagram.tsx`,
  zero dependencies beyond React:

```tsx
import { AnimatedFlowDiagram, type DiagramSpec } from "./AnimatedFlowDiagram";

const spec: DiagramSpec = {
  title: "Deploy pipeline",
  layout: "linear",
  nodes: [
    { id: "build", title: "Build", subtitle: "CI · 4 min", color: "#34d399" },
    { id: "test", title: "Test", subtitle: "Unit + e2e", color: "#e5e7eb" },
    { id: "prod", title: "Production", subtitle: "Canary 5% → 100%", color: "#fb923c" },
  ],
  edges: [
    { from: "build", to: "test" },
    { from: "test", to: "prod", label: "green" },
  ],
};

export const Diagram = () => <AnimatedFlowDiagram spec={spec} />;
```

## Layouts

| Layout   | For                                                        |
| -------- | ---------------------------------------------------------- |
| `loop`   | Cycles that return to the start — agent loops, SDLC, feedback systems. Side branches via `branchOf`. |
| `linear` | Pipelines and sequences — CI/CD, onboarding, request handling. Snakes onto a second row past five nodes. |
| `branch` | Forks, joins, decision trees — layered by depth.           |
| `hub`    | One centre node with spokes — platform + consumers, orchestrator + workers. |

Auto-layout is the default; any node can pin itself with `x`/`y`
(percent of canvas).

## Spec

Full schema, colour palette, and design rules: [references/spec.md](references/spec.md).
Worked examples: [examples/sdlc-loop.json](examples/sdlc-loop.json)
(rendered: [examples/sdlc-loop.html](examples/sdlc-loop.html)) and
[examples/deploy-pipeline.json](examples/deploy-pipeline.json).

## How it works

- `SKILL.md` — instructions the agent follows: extract the flow, write the
  spec, render, verify, deliver.
- `assets/template.html` — the HTML renderer. The agent embeds the spec
  into a copy; layout, packets, sequence highlighting, and controls are
  all in the file.
- `assets/react/AnimatedFlowDiagram.tsx` — the same renderer as a typed
  React component.
- Animation respects `prefers-reduced-motion` (starts paused).

## Licence

MIT — see [LICENSE](LICENSE).
