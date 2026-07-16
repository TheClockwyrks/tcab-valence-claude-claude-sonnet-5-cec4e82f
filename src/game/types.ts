export type DamageType = "energy" | "kinetic" | "nuclear";

export type TowerId = "emitter" | "ionizer" | "cleaver" | "reactor" | "beam" | "catalyst" | "moderator";

export const DAMAGE_TOWERS: TowerId[] = ["emitter", "ionizer", "cleaver", "reactor", "beam"];
export const SUPPORT_TOWERS: TowerId[] = ["catalyst", "moderator"];

export type Branch = "A" | "B" | null;

export type TargetPriority = "first" | "last" | "nearest" | "farthest" | "strongest" | "weakest";
export const TARGET_PRIORITIES: TargetPriority[] = ["first", "last", "nearest", "farthest", "strongest", "weakest"];

export type PathStyle = "curved" | "straight";
export type Topology = "single" | "branching" | "multiple";

export interface Vec2 {
  x: number;
  y: number;
}

/** A single path: an ordered polyline plus cumulative arc-length lookup. */
export interface GamePath {
  id: number;
  points: Vec2[];
  /** cumulative arc length at each point, same length as points */
  cumLen: number[];
  totalLen: number;
  inletPos: Vec2;
  collectorPos: Vec2;
}

export interface MapDef {
  id: string;
  name: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topology: Topology;
  pathStyle: PathStyle;
  description: string;
  paths: GamePath[];
  /** distinct inlet marker positions to render (dedup shared mouths) */
  inlets: Vec2[];
  /** distinct collector marker positions to render (dedup shared drains) */
  collectors: Vec2[];
}

export type MatterKind = "atom" | "cluster" | "isotope" | "boss";

export interface Traits {
  bonded: boolean;
  heavy: boolean;
  inert: boolean;
}

export interface MatterUnit {
  id: number;
  kind: MatterKind;
  traits: Traits;
  pathId: number;
  arc: number;
  baseSpeed: number;
  radius: number;

  // atom-like hp (electrons). Used directly for 'atom', and as the "shell" hp for isotope/boss.
  electrons: number;
  electronsMax: number;

  // bonded cluster
  bondPool?: number;
  bondPoolMax?: number;
  clusterAtomsRemaining?: number;
  clusterAtomElectrons?: number;
  fragmentThresholds?: number[];

  // isotope / boss decay
  decayChain?: Array<"alpha" | "beta">;
  decayEmitted?: number;

  // detection
  revealed: boolean;
  revealUntilMs: number;

  // per-tick status (recomputed every tick)
  slowMultiplier: number;
  exciteBonus: number;
  brittleBonus: number;
  markBonus: number;
  markUntilMs: number;
  impactorSlowUntilMs: number;
  impactorSlowMult: number;

  bounty: number;
  /** fixed leak cost for non-atom kinds; atoms/nobles leak their remaining electrons instead */
  leakFixed?: number;
  displayName: string;
}

export interface Projectile {
  id: number;
  fromTowerId: number;
  damageType: DamageType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetUnitId: number | null;
  damage: number;
  speed: number;
  splashRadius?: number;
  pierce?: number;
  bondMultiplier: number;
  heavyBonus: number;
  sourceBranchEffect?: TowerId;
  spawnAt: number;
  maxLifeMs: number;
  hitUnitIds?: Set<number>;
  spreadIndex?: number;
}

export interface TowerInstance {
  id: number;
  type: TowerId;
  x: number;
  y: number;
  tier: 1 | 2 | 3;
  branch: Branch;
  targetPriority: TargetPriority;
  inertPriority: boolean;
  cooldownMs: number;
  headAngle: number;
  targetUnitId: number | null;
  totalSpent: number;
  builtOnRound: number;
  builtDuringOpeningOrBuildPhase: boolean;
  fireFlashUntilMs: number;
  fallout?: { x: number; y: number; untilMs: number; radius: number };
}

export interface FxEvent {
  system: string;
  x: number;
  y: number;
  scale?: number;
}

export interface SfxEvent {
  name: string;
}

export type GameOutcome = "victory" | "defeat" | null;

export interface RoundSpawnEntry {
  atMs: number;
  spec: UnitSpec;
}

export interface UnitSpec {
  kind: MatterKind;
  traits: Traits;
  electrons: number;
  bondAtoms?: number;
  bondPool?: number;
  decaySteps?: number;
  speed: number;
}
