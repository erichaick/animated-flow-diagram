# Diagram spec reference

A diagram is one JSON object. The same spec drives the HTML template and
the React component.

```json
{
  "title": "AI-native SDLC loop",
  "subtitle": "How the loop runs in an agentic coding workflow",
  "layout": "loop",
  "theme": "dark",
  "nodes": [
    {
      "id": "plan",
      "title": "Plan",
      "subtitle": "Opus · plan mode",
      "description": "Main session drafts the plan",
      "icon": "🧭",
      "color": "#a78bfa"
    }
  ],
  "edges": [
    { "from": "plan", "to": "code", "label": "approved" }
  ],
  "sequence": ["plan", "code"]
}
```

## Fields

### Top level

| Field      | Required | Notes                                             |
| ---------- | -------- | ------------------------------------------------- |
| `title`    | yes      | Shown above the diagram.                          |
| `subtitle` | no       | One line under the title.                         |
| `layout`   | no       | `loop` (default), `linear`, `branch`, `hub`.      |
| `theme`    | no       | `dark` (default) or `light`. Toggleable in page.  |
| `nodes`    | yes      | 3–12 nodes; 5–9 reads best.                      |
| `edges`    | yes      | Connections between node ids.                     |
| `sequence` | no       | Highlight order of node ids. Default: node order. |

### Node

| Field         | Required | Notes                                                              |
| ------------- | -------- | ------------------------------------------------------------------ |
| `id`          | yes      | Unique, kebab-case.                                                |
| `title`       | yes      | 1–3 words.                                                         |
| `subtitle`    | no       | Short phrase: model, tool, owner, cadence.                         |
| `description` | no       | One line, max ~48 chars, shown small under the subtitle.           |
| `icon`        | no       | Single emoji or glyph shown left of the title.                     |
| `color`       | no       | Hex accent. Default: palette colour by node index.                 |
| `branchOf`    | no       | Id of the node this one branches off (loop layout side branches).  |
| `role`        | no       | `"hub"` marks the centre node in hub layout.                       |
| `x`, `y`      | no       | Position override, 0–100 percent of canvas (node centre).          |

### Edge

| Field   | Required | Notes                                                        |
| ------- | -------- | ------------------------------------------------------------ |
| `from`  | yes      | Source node id.                                              |
| `to`    | yes      | Target node id.                                              |
| `label` | no       | Short label at the edge midpoint. Use sparingly.             |
| `color` | no       | Hex. Default: source node's colour.                          |
| `curve` | no       | Bend amount, -1 to 1. Default: auto (gentle, away from centre). |

## Default palette

Assign by meaning, not by order, when the flow has natural phases:

| Colour    | Suggested meaning              |
| --------- | ------------------------------ |
| `#a78bfa` | planning / thinking            |
| `#60a5fa` | exploration / reading          |
| `#34d399` | building / happy path          |
| `#fb923c` | parallel work / worktrees      |
| `#e5e7eb` | verification / neutral checks  |
| `#f87171` | review / security / failure    |
| `#facc15` | human gate / approval          |
| `#2dd4bf` | monitoring / feedback          |
| `#f472b6` | external system / user         |
| `#94a3b8` | infrastructure / background    |

## Layout rules

- **loop**: main nodes (no `branchOf`) are placed clockwise on an ellipse
  starting at the top. Branch nodes sit outside the ellipse near their
  parent. The closing edge (last → first) is expected; give it a label if
  the loop-back condition matters.
- **linear**: nodes chain left → right in spec order, snaking to a second
  row after five. Edges usually connect consecutive nodes.
- **branch**: nodes are layered left → right by longest path from a root;
  nodes in the same layer stack vertically. Good for forks/joins and trees.
- **hub**: the `role: "hub"` node (or first node) sits in the centre, the
  rest on a circle around it.
- `x`/`y` overrides win over auto-layout for that node only; edges follow.

## Animation rules (renderer behaviour)

- Packets travel every edge continuously; dash flow shows direction.
- The active node (from `sequence`) glows and scales slightly, advancing
  every ~1.6s at 1× speed; edges leaving the active node brighten.
- Controls: play/pause, step to next node, speed (0.5×/1×/2×), theme,
  9:16 record mode. `prefers-reduced-motion` starts paused.
- The canvas scales to fit while keeping node text readable; minimum
  node size is fixed, so very large diagrams scroll rather than shrink
  text below legibility.
