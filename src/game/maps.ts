import type { GamePath, MapDef, Vec2 } from "./types";

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const y =
    0.5 *
    (2 * p1.y +
      (-p0.y + p2.y) * t +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
  return { x, y };
}

/** Sample a smooth Catmull-Rom spline through `controls`, `segSamples` points per segment. */
function smoothPath(controls: Vec2[], segSamples = 18): Vec2[] {
  const pts: Vec2[] = [];
  const n = controls.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = controls[Math.max(0, i - 1)];
    const p1 = controls[i];
    const p2 = controls[i + 1];
    const p3 = controls[Math.min(n - 1, i + 2)];
    const steps = i === n - 2 ? segSamples + 1 : segSamples;
    for (let s = 0; s < steps; s++) {
      const t = s / segSamples;
      pts.push(catmullRom(p0, p1, p2, p3, t));
    }
  }
  return pts;
}

let pathIdCounter = 0;

function buildPath(points: Vec2[]): GamePath {
  const cumLen: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    cumLen.push(cumLen[i - 1] + Math.hypot(dx, dy));
  }
  return {
    id: pathIdCounter++,
    points,
    cumLen,
    totalLen: cumLen[cumLen.length - 1],
    inletPos: points[0],
    collectorPos: points[points.length - 1],
  };
}

/** Position and tangent angle at arc-length `arc` along a path. */
export function pointAtArc(path: GamePath, arc: number): { pos: Vec2; angle: number } {
  const clamped = Math.max(0, Math.min(path.totalLen, arc));
  const { points, cumLen } = path;
  let lo = 0;
  let hi = cumLen.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cumLen[mid] <= clamped) lo = mid;
    else hi = mid;
  }
  const segLen = cumLen[hi] - cumLen[lo] || 1;
  const t = (clamped - cumLen[lo]) / segLen;
  const a = points[lo];
  const b = points[hi];
  const pos = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  return { pos, angle };
}

function easyMap(): MapDef {
  pathIdCounter = 0;
  const controls: Vec2[] = [
    { x: 20, y: 140 },
    { x: 230, y: 140 },
    { x: 420, y: 230 },
    { x: 330, y: 380 },
    { x: 140, y: 460 },
    { x: 160, y: 610 },
    { x: 430, y: 650 },
    { x: 660, y: 560 },
    { x: 610, y: 390 },
    { x: 810, y: 300 },
    { x: 960, y: 340 },
  ];
  const path = buildPath(smoothPath(controls));
  return {
    id: "easy-loop",
    name: "ELECTROLYSIS LOOP",
    difficulty: "Easy",
    topology: "single",
    pathStyle: "curved",
    description: "One inlet, one collector, one winding channel. No fork — everything travels the same route.",
    paths: [path],
    inlets: [path.inletPos],
    collectors: [path.collectorPos],
  };
}

function mediumMap(): MapDef {
  pathIdCounter = 0;
  const trunkIn: Vec2[] = [
    { x: 20, y: 380 },
    { x: 150, y: 380 },
  ];
  const upper: Vec2[] = [
    { x: 150, y: 150 },
    { x: 520, y: 150 },
    { x: 520, y: 300 },
  ];
  const lower: Vec2[] = [
    { x: 150, y: 610 },
    { x: 520, y: 610 },
    { x: 520, y: 460 },
  ];
  const shared: Vec2[] = [
    { x: 700, y: 300 },
    { x: 700, y: 460 },
    { x: 960, y: 460 },
  ];
  // Both lanes converge to (700,380)-ish then run a shared final stretch to one collector.
  const pathA = buildPath([...trunkIn, ...upper, { x: 700, y: 380 }, { x: 960, y: 380 }]);
  const pathB = buildPath([...trunkIn, ...lower, { x: 700, y: 380 }, { x: 960, y: 380 }]);
  void shared;
  return {
    id: "medium-fork",
    name: "SUBSTRATE FORK",
    difficulty: "Medium",
    topology: "branching",
    pathStyle: "straight",
    description: "A shared inlet forks into two lanes that rejoin for a shared final run to one collector.",
    paths: [pathA, pathB],
    inlets: [trunkIn[0]],
    collectors: [{ x: 960, y: 380 }],
  };
}

function hardMap(): MapDef {
  pathIdCounter = 0;
  const track1 = buildPath(
    smoothPath([
      { x: 20, y: 100 },
      { x: 260, y: 100 },
      { x: 380, y: 200 },
      { x: 260, y: 320 },
      { x: 480, y: 350 },
      { x: 680, y: 270 },
      { x: 760, y: 130 },
      { x: 950, y: 130 },
    ])
  );
  const track2 = buildPath(
    smoothPath([
      { x: 20, y: 680 },
      { x: 260, y: 680 },
      { x: 400, y: 580 },
      { x: 290, y: 460 },
      { x: 520, y: 430 },
      { x: 700, y: 510 },
      { x: 800, y: 650 },
      { x: 950, y: 650 },
    ])
  );
  return {
    id: "hard-cells",
    name: "ISOLATED CELLS",
    difficulty: "Hard",
    topology: "multiple",
    pathStyle: "curved",
    description: "Two fully independent tracks, each with its own inlet and collector. Every front needs its own coverage.",
    paths: [track1, track2],
    inlets: [track1.inletPos, track2.inletPos],
    collectors: [track1.collectorPos, track2.collectorPos],
  };
}

export const MAPS: MapDef[] = [easyMap(), mediumMap(), hardMap()];

export function getMap(id: string): MapDef {
  const m = MAPS.find((mm) => mm.id === id);
  if (!m) throw new Error(`unknown map ${id}`);
  return m;
}
