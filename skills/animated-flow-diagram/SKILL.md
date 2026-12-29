---
name: animated-flow-diagram
description: Create animated flow diagrams — looping workflows, pipelines, and system loops with glowing packets travelling along edges, marching-ants connectors, and nodes lighting up in sequence. Use when the user asks to draw, visualise, or animate a flow, workflow, pipeline, loop, process, or architecture diagram, or wants a diagram like the AI-native SDLC loop. Produces a self-contained HTML file by default, or a React + TypeScript component when asked.
---

# Animated Flow Diagram

Turn a described flow into an animated diagram: colour-coded nodes, curved
edges with flowing dashes, packets travelling along the edges, and each node
highlighting in sequence. The diagram is defined by a small JSON spec; the
renderer does layout and animation.

## Workflow

1. **Understand the flow.** From the user's description, a document, or code
   they point at, extract: the steps (nodes), how they connect (edges), any
   side branches, gates/approvals, and where it loops back. If the flow is
   ambiguous in a way that changes the diagram, ask one short question;
   otherwise proceed with sensible defaults.
2. **Write the spec.** Create `<name>.json` following
   [references/spec.md](references/spec.md). Keep node titles to 1–3 words,
   subtitles to a short phrase, descriptions to one line. 5–9 nodes reads
   best; split larger flows into two diagrams.
3. **Render HTML (default).** Copy `assets/template.html` to
   `<name>.html` and replace the line `const SPEC = /*__SPEC__*/ null;`
   with `const SPEC = <the spec JSON>;`. The result is a single
   self-contained file — no dependencies, works offline, screen-records
   well. It includes play/pause, step, speed, dark/light theme, a 9:16
   record mode, and export buttons (PNG/SVG snapshot, Mermaid source to
   clipboard, Video recording of one full loop) — mention these when delivering.
4. **React + TypeScript (when asked, or when embedding in a project).**
   Copy the `AnimatedFlowDiagram.tsx` component from the skill repository
   (https://github.com/erichaick/animated-flow-diagram, `assets/react/`)
   into the project and render
   `<AnimatedFlowDiagram spec={spec} />`. It has no dependencies beyond
   React and accepts the same spec shape (types are exported from the file).
5. **Verify before delivering.** Check the spec is valid JSON, every edge
   references existing node ids, and the HTML file contains the spec (not
   the `null` placeholder). If a headless browser is available, screenshot
   the HTML and confirm nodes don't overlap and labels are readable; fix
   layout choice or add `x`/`y` overrides if they do.
6. **Deliver** the HTML file (and the spec JSON, so the user can hand-edit
   and re-render), and tell the user how to open it and what the controls do.

## Choosing a layout

- `loop` — cycles that return to the start (agent loops, SDLC, feedback
  systems). Nodes sit on an ellipse; mark side branches with `branchOf`.
- `linear` — pipelines and sequences (CI/CD, onboarding, request handling).
  Chains left to right, snaking onto a second row past five nodes.
- `branch` — flows that fork and rejoin, decision trees. Layered by depth.
- `hub` — one central node with spokes (platform + consumers, orchestrator
  + workers). Mark the centre with `"role": "hub"`.

Auto-layout handles most cases. Add `x`/`y` (0–100, percent of canvas) to a
node only when auto-layout puts it in the wrong place.

## Design rules

- One accent colour per node; reuse a colour only for the same actor/phase.
  Default palette is in the spec reference — assign colours by meaning
  (e.g. purple = planning, orange = parallel work, red = review/security,
  yellow = human gate).
- Edge labels only where the connection isn't obvious ("approved",
  "threshold breached", "loops back"). Unlabelled edges are fine.
- `sequence` defines the highlight order; default is node order. For loops,
  end the sequence where the cycle restarts.
- Human approval points, gates, and external systems deserve their own
  node — they are usually the point of the diagram.
- Don't invent steps the user didn't describe. If you add a connective
  step for readability, say so when delivering.

## Importing Mermaid

When the user pastes a Mermaid flowchart (or points at a `.mmd` file or a
fenced `mermaid` block) and wants it animated, convert it to a spec:

- Each Mermaid node id becomes a spec node; the label becomes `title`
  (split on `<br/>` into `title` + `subtitle`). Strip quotes and shape
  brackets (`[]`, `()`, `{}`, `(())`).
- Each `-->` becomes an edge; `-->|label|` keeps its label. `---` and
  `-.->` become edges too (note dashed intent in the label if it matters).
- A cycle in the graph → `loop` layout; a central node with many spokes →
  `hub`; otherwise `branch` (or `linear` for a simple chain).
- `subgraph` members: pick the member the rest connect through as parent
  and mark the others `branchOf` it, or fold the subgraph name into
  subtitles. Don't drop nodes silently — if the source has more than
  ~10 nodes, ask which to keep or split into two diagrams.
- Assign colours by meaning (see `references/spec.md` palette), add icons
  sparingly, and set `sequence` to the main path through the graph.
- Deliver the animated HTML plus the spec, and offer the Mermaid export
  button for round-tripping back.

## Files

- `assets/template.html` — self-contained HTML renderer (spec goes in).
- React + TypeScript component: `assets/react/AnimatedFlowDiagram.tsx` in
  the skill repository (not in the installed skill folder).
- `references/spec.md` — spec schema, palette, layout and animation rules.
- Worked examples (`examples/` in the skill repository): AI-native SDLC
  loop (loop layout) and a deploy pipeline (linear layout).
