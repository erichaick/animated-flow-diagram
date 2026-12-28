/**
 * AnimatedFlowDiagram — animated flow diagrams for React + TypeScript.
 *
 * Renders a diagram spec as colour-coded nodes with curved, flowing edges,
 * packets travelling along the edges, and nodes highlighting in sequence.
 * No dependencies beyond React.
 *
 * Usage:
 *   import { AnimatedFlowDiagram, type DiagramSpec } from "./AnimatedFlowDiagram";
 *   const spec: DiagramSpec = { title: "Deploy", layout: "linear", nodes: [...], edges: [...] };
 *   <AnimatedFlowDiagram spec={spec} />
 */
import { useEffect, useMemo, useRef, useState } from "react";

export type DiagramLayout = "loop" | "linear" | "branch" | "hub";

export interface DiagramNode {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  icon?: string;
  color?: string;
  /** Id of the node this one branches off (loop layout side branches). */
  branchOf?: string;
  role?: "hub";
  /** Position override, 0–100 percent of canvas (node centre). */
  x?: number;
  y?: number;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  color?: string;
  /** Bend amount, -1 to 1. Default: gentle bend away from centre. */
  curve?: number;
}

export interface DiagramSpec {
  title: string;
  subtitle?: string;
  layout?: DiagramLayout;
  theme?: "dark" | "light";
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  /** Highlight order of node ids. Default: node order. */
  sequence?: string[];
}

const PALETTE = [
  "#a78bfa", "#60a5fa", "#34d399", "#fb923c", "#e5e7eb",
  "#f87171", "#facc15", "#2dd4bf", "#f472b6", "#94a3b8",
];

const W = 1240;
const H = 820;
const NW = 232;
const NH = 94;

type Pos = { x: number; y: number };

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

function layoutNodes(spec: DiagramSpec): Map<string, Pos> {
  const pos = new Map<string, Pos>();
  const main = spec.nodes.filter((n) => !n.branchOf);
  const cx = W / 2;
  const cy = H / 2;
  const kind = spec.layout ?? "loop";

  if (kind === "linear") {
    const perRow = Math.min(5, main.length);
    const rows = Math.ceil(main.length / perRow);
    main.forEach((n, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, main.length - row * perRow);
      let col = i % perRow;
      if (row % 2 === 1) col = inRow - 1 - col;
      pos.set(n.id, {
        x: inRow === 1 ? cx : 150 + col * ((W - 300) / (inRow - 1)),
        y: rows === 1 ? cy : 190 + row * ((H - 380) / (rows - 1)),
      });
    });
  } else if (kind === "branch") {
    const depth = new Map(spec.nodes.map((n) => [n.id, 0]));
    for (let iter = 0; iter < spec.nodes.length; iter++) {
      let changed = false;
      for (const e of spec.edges) {
        if (
          depth.has(e.from) && depth.has(e.to) &&
          (depth.get(e.to) ?? 0) < (depth.get(e.from) ?? 0) + 1
        ) {
          depth.set(e.to, (depth.get(e.from) ?? 0) + 1);
          changed = true;
        }
      }
      if (!changed) break;
    }
    const layers = new Map<number, DiagramNode[]>();
    for (const n of main) {
      const d = depth.get(n.id) ?? 0;
      layers.set(d, [...(layers.get(d) ?? []), n]);
    }
    const maxD = Math.max(0, ...layers.keys());
    for (const [d, layer] of layers) {
      const x = maxD === 0 ? cx : 160 + d * ((W - 320) / maxD);
      layer.forEach((n, i) => {
        pos.set(n.id, {
          x,
          y: layer.length === 1
            ? cy
            : cy + (i - (layer.length - 1) / 2) *
                Math.min(190, (H - 220) / layer.length),
        });
      });
    }
  } else if (kind === "hub") {
    const hub = main.find((n) => n.role === "hub") ?? main[0];
    const spokes = main.filter((n) => n !== hub);
    if (hub) pos.set(hub.id, { x: cx, y: cy });
    spokes.forEach((n, i) => {
      const a = -Math.PI / 2 + (i / Math.max(1, spokes.length)) * Math.PI * 2;
      pos.set(n.id, {
        x: cx + W * 0.38 * Math.cos(a),
        y: cy + H * 0.36 * Math.sin(a),
      });
    });
  } else {
    main.forEach((n, i) => {
      const a = -Math.PI / 2 + (i / Math.max(1, main.length)) * Math.PI * 2;
      pos.set(n.id, {
        x: cx + W * 0.365 * Math.cos(a),
        y: cy + H * 0.345 * Math.sin(a),
      });
    });
  }

  for (const n of spec.nodes) {
    if (!n.branchOf || pos.has(n.id)) continue;
    const p = pos.get(n.branchOf) ?? { x: cx, y: cy };
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    pos.set(n.id, {
      x: clamp(p.x + (dx / len) * 235, 150, W - 150),
      y: clamp(p.y + (dy / len) * 235, 80, H - 80),
    });
  }
  for (const n of spec.nodes) {
    if (typeof n.x === "number" && typeof n.y === "number") {
      pos.set(n.id, { x: (n.x / 100) * W, y: (n.y / 100) * H });
    }
  }
  return pos;
}

function rectExit(c: Pos, toward: Pos, hw: number, hh: number): Pos {
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  if (!dx && !dy) return { ...c };
  const t = Math.min(
    dx ? hw / Math.abs(dx) : Infinity,
    dy ? hh / Math.abs(dy) : Infinity,
  );
  return { x: c.x + dx * t, y: c.y + dy * t };
}

export interface AnimatedFlowDiagramProps {
  spec: DiagramSpec;
  /** Show play/pause, step and speed controls. Default true. */
  controls?: boolean;
  className?: string;
}

export function AnimatedFlowDiagram({
  spec,
  controls = true,
  className,
}: AnimatedFlowDiagramProps) {
  const dark = spec.theme !== "light";
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [activeIdx, setActiveIdx] = useState(0);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const packetRefs = useRef<(SVGCircleElement | null)[][]>([]);
  const stateRef = useRef({ playing, speed, dist: 0, timer: 0 });
  stateRef.current.playing = playing;
  stateRef.current.speed = speed;

  const colourOf = useMemo(() => {
    const map = new Map<string, string>();
    spec.nodes.forEach((n, i) =>
      map.set(n.id, n.color ?? PALETTE[i % PALETTE.length]));
    return map;
  }, [spec]);

  const sequence = useMemo(() => {
    const ids = new Set(spec.nodes.map((n) => n.id));
    const seq = (spec.sequence ?? []).filter((id) => ids.has(id));
    return seq.length ? seq : spec.nodes.map((n) => n.id);
  }, [spec]);

  const pos = useMemo(() => layoutNodes(spec), [spec]);
  const activeId = sequence[activeIdx % Math.max(1, sequence.length)];

  const edgeGeom = useMemo(() => {
    const cx = W / 2;
    const cy = H / 2;
    return spec.edges.flatMap((e) => {
      const a = pos.get(e.from);
      const b = pos.get(e.to);
      if (!a || !b) return [];
      const start = rectExit(a, b, NW / 2 + 4, NH / 2 + 4);
      const end = rectExit(b, a, NW / 2 + 12, NH / 2 + 12);
      const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
      let ctrl: Pos;
      if (typeof e.curve === "number") {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const len = Math.hypot(dx, dy) || 1;
        ctrl = {
          x: mid.x + (-dy / len) * e.curve * len * 0.22,
          y: mid.y + (dx / len) * e.curve * len * 0.22,
        };
      } else {
        const dx = mid.x - cx;
        const dy = mid.y - cy;
        const len = Math.hypot(dx, dy) || 1;
        ctrl = { x: mid.x + (dx / len) * 34, y: mid.y + (dy / len) * 34 };
      }
      return [{
        edge: e,
        colour: e.color ?? colourOf.get(e.from) ?? "#888",
        d: `M${start.x},${start.y} Q${ctrl.x},${ctrl.y} ${end.x},${end.y}`,
        labelPos: {
          x: (start.x + 2 * ctrl.x + end.x) / 4,
          y: (start.y + 2 * ctrl.y + end.y) / 4 - 6,
        },
      }];
    });
  }, [spec, pos, colourOf]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const s = stateRef.current;
      if (s.playing) {
        s.dist += dt * 150 * s.speed;
        s.timer += dt * s.speed;
        if (s.timer >= 1.6) {
          s.timer = 0;
          setActiveIdx((i) => i + 1);
        }
      }
      pathRefs.current.forEach((path, i) => {
        if (!path) return;
        const length = path.getTotalLength();
        packetRefs.current[i]?.forEach((pkt, j) => {
          if (!pkt) return;
          const d = (s.dist + i * 90 + j * (length / 2)) % length;
          const pt = path.getPointAtLength(d);
          pkt.setAttribute("cx", String(pt.x));
          pkt.setAttribute("cy", String(pt.y));
        });
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const markerId = (c: string) => `afd-arrow-${c.replace(/[^a-z0-9]/gi, "")}`;
  const colours = [...new Set(edgeGeom.map((g) => g.colour))];
  const surface = dark ? "#131a29" : "#ffffff";
  const text = dark ? "#eef2f8" : "#16203a";
  const muted = dark ? "#93a3bb" : "#5b6b87";
  const bg = dark ? "#0b0f17" : "#f4f6fb";

  return (
    <div
      className={className}
      style={{
        background: bg, color: text, borderRadius: 16, padding: 20,
        fontFamily:
          'ui-sans-system, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <style>{`@keyframes afd-march { to { stroke-dashoffset: -14; } }`}</style>
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 28, fontWeight: 700 }}>{spec.title}</div>
        {spec.subtitle && (
          <div style={{ color: muted, marginTop: 4 }}>{spec.subtitle}</div>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
        <defs>
          {colours.map((c) => (
            <marker
              key={c} id={markerId(c)} viewBox="0 0 10 10" refX={8.5}
              refY={5} markerWidth={7} markerHeight={7}
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" fill={c} />
            </marker>
          ))}
        </defs>
        {edgeGeom.map((g, i) => (
          <g key={i}>
            <path
              ref={(node) => { pathRefs.current[i] = node; }}
              d={g.d} fill="none" stroke={g.colour}
              strokeWidth={g.edge.from === activeId ? 3 : 2.2}
              strokeDasharray="7 7"
              opacity={g.edge.from === activeId ? 1 : 0.75}
              markerEnd={`url(#${markerId(g.colour)})`}
              style={{
                animation: playing ? "afd-march 1.1s linear infinite" : "none",
              }}
            />
            {g.edge.label && (
              <text
                x={g.labelPos.x} y={g.labelPos.y} textAnchor="middle"
                fontSize={13} fill={muted}
                style={{
                  paintOrder: "stroke", stroke: bg, strokeWidth: 5,
                  strokeLinejoin: "round",
                }}
              >
                {g.edge.label}
              </text>
            )}
            {[0, 1].map((j) => (
              <circle
                key={j} r={5} fill={g.colour}
                ref={(node) => {
                  packetRefs.current[i] = packetRefs.current[i] ?? [];
                  packetRefs.current[i][j] = node;
                }}
                style={{ filter: `drop-shadow(0 0 6px ${g.colour})` }}
              />
            ))}
          </g>
        ))}
        {spec.nodes.map((n) => {
          const p = pos.get(n.id);
          if (!p) return null;
          const colour = colourOf.get(n.id) ?? "#888";
          const active = n.id === activeId;
          const tx = n.icon ? -NW / 2 + 52 : -NW / 2 + 18;
          return (
            <g key={n.id} transform={`translate(${p.x},${p.y})`}>
              <rect
                x={-NW / 2} y={-NH / 2} width={NW} height={NH} rx={16}
                fill={surface} stroke={colour}
                strokeWidth={active ? 3 : 1.6}
                style={{
                  filter: active ? `drop-shadow(0 0 14px ${colour})` : undefined,
                  transition: "filter .35s ease",
                }}
              />
              {n.icon && (
                <text x={-NW / 2 + 16} y={8} fontSize={23}>{n.icon}</text>
              )}
              <text
                x={tx} y={n.subtitle || n.description ? -12 : 7}
                fontSize={19} fontWeight={650} fill={text}
              >
                {n.title}
              </text>
              {n.subtitle && (
                <text x={tx} y={n.description ? 12 : 16} fontSize={13.5} fill={muted}>
                  {n.subtitle}
                </text>
              )}
              {n.description && (
                <text x={tx} y={32} fontSize={12} fill={muted}>
                  {n.description}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {controls && (
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          <button type="button" onClick={() => setPlaying((p) => !p)}>
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => {
              stateRef.current.timer = 0;
              setActiveIdx((i) => i + 1);
            }}
          >
            Step ▸
          </button>
          <button
            type="button"
            onClick={() =>
              setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))}
          >
            Speed {speed}×
          </button>
        </div>
      )}
    </div>
  );
}
