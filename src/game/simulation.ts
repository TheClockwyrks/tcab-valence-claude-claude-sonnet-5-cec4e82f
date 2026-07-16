import type {
  Branch,
  DamageType,
  FxEvent,
  GameOutcome,
  MapDef,
  MatterUnit,
  Projectile,
  SfxEvent,
  TargetPriority,
  TowerId,
  TowerInstance,
} from "./types";
import {
  BUILD_PHASE_S,
  EARLY_SEND_PER_SEC,
  INTEREST_CAP,
  INTEREST_RATE,
  ROUND_CLEAR_BASE,
  ROUND_CLEAR_PER_ROUND,
  SELL_REFUND,
  START_ENERGY,
  START_INTEGRITY,
  TICK_MS,
  TICK_S,
  TOTAL_ROUNDS,
  TOWER_FOOTPRINT_R,
  PATH_CLEARANCE,
  BOARD_X0,
  BOARD_X1,
  BOARD_Y0,
  BOARD_Y1,
} from "./constants";
import { pointAtArc } from "./maps";
import { applyDamage, freedAtomSpec, leakValue, resetUnitIdCounter, spawnUnit } from "./matter";
import { generateRound, type GeneratedRound } from "./waves";
import { buildCost, getTowerStats, upgradeCost, type TowerLiveStats } from "./towers";

export type RoundState = "opening" | "build" | "active" | "cleared" | "done";

interface FalloutZone {
  x: number;
  y: number;
  radius: number;
  untilMs: number;
  dmgPerSec: number;
}

function dist(x0: number, y0: number, x1: number, y1: number) {
  return Math.hypot(x1 - x0, y1 - y0);
}

function segmentDistance(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return dist(px, py, x0, y0);
  let t = ((px - x0) * dx + (py - y0) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return dist(px, py, x0 + dx * t, y0 + dy * t);
}

export class Simulation {
  map: MapDef;
  units = new Map<number, MatterUnit>();
  towers = new Map<number, TowerInstance>();
  projectiles: Projectile[] = [];
  falloutZones: FalloutZone[] = [];

  fxQueue: FxEvent[] = [];
  sfxQueue: SfxEvent[] = [];

  energy = START_ENERGY;
  integrity = START_INTEGRITY;
  score = 0;

  round = 0;
  roundState: RoundState = "opening";
  buildPhaseRemainingMs = 0;
  roundElapsedMs = 0;
  currentRoundData: GeneratedRound | null = null;
  spawnCursor = 0;
  unitsSpawnedThisRound = 0;

  pathAssignCounter = 0;
  outcome: GameOutcome = null;
  clockMs = 0;

  private nextTowerId = 1;
  private nextProjectileId = 1;
  selectedTowerId: number | null = null;

  constructor(map: MapDef) {
    this.map = map;
    resetUnitIdCounter();
  }

  // ---------------------------------------------------------------- helpers

  private pushFx(system: string, x: number, y: number, scale = 1) {
    this.fxQueue.push({ system, x, y, scale });
  }
  private pushSfx(name: string) {
    this.sfxQueue.push({ name });
  }

  towerStats(t: TowerInstance): TowerLiveStats {
    return getTowerStats(t.type, t.tier, t.branch);
  }

  isPlacementLegal(x: number, y: number, ignoreTowerId: number | null = null): boolean {
    if (x - TOWER_FOOTPRINT_R < BOARD_X0 || x + TOWER_FOOTPRINT_R > BOARD_X1) return false;
    if (y - TOWER_FOOTPRINT_R < BOARD_Y0 || y + TOWER_FOOTPRINT_R > BOARD_Y1) return false;
    for (const path of this.map.paths) {
      for (let i = 1; i < path.points.length; i++) {
        const a = path.points[i - 1];
        const b = path.points[i];
        if (segmentDistance(x, y, a.x, a.y, b.x, b.y) < TOWER_FOOTPRINT_R + PATH_CLEARANCE) return false;
      }
    }
    for (const t of this.towers.values()) {
      if (t.id === ignoreTowerId) continue;
      if (dist(x, y, t.x, t.y) < TOWER_FOOTPRINT_R * 2) return false;
    }
    return true;
  }

  buildTower(type: TowerId, x: number, y: number): TowerInstance | null {
    const cost = buildCost(type);
    if (this.energy < cost) return null;
    if (!this.isPlacementLegal(x, y)) return null;
    this.energy -= cost;
    const t: TowerInstance = {
      id: this.nextTowerId++,
      type,
      x,
      y,
      tier: 1,
      branch: null,
      targetPriority: "first",
      inertPriority: false,
      cooldownMs: 0,
      headAngle: 0,
      targetUnitId: null,
      totalSpent: cost,
      builtOnRound: this.round,
      builtDuringOpeningOrBuildPhase: this.roundState === "opening" || this.roundState === "build",
      fireFlashUntilMs: 0,
    };
    this.towers.set(t.id, t);
    this.pushSfx("build_place");
    this.pushFx("muzzle_energy", x, y, 0.6);
    return t;
  }

  upgradeTower(id: number): boolean {
    const t = this.towers.get(id);
    if (!t) return false;
    if (t.tier === 1) {
      const cost = upgradeCost(t.type, 2);
      if (this.energy < cost) return false;
      this.energy -= cost;
      t.totalSpent += cost;
      t.tier = 2;
      return true;
    }
    if (t.tier === 2) {
      const cost = upgradeCost(t.type, 3);
      if (this.energy < cost) return false;
      this.energy -= cost;
      t.totalSpent += cost;
      t.tier = 3;
      // branch chosen via chooseBranch()
      return true;
    }
    return false;
  }

  chooseBranch(id: number, branch: Branch): boolean {
    const t = this.towers.get(id);
    if (!t || t.tier !== 3 || t.branch) return false;
    t.branch = branch;
    return true;
  }

  sellTower(id: number): boolean {
    const t = this.towers.get(id);
    if (!t) return false;
    const fullRefund = t.builtDuringOpeningOrBuildPhase && this.round === t.builtOnRound && this.roundState !== "active";
    const refund = fullRefund ? t.totalSpent : Math.floor(t.totalSpent * SELL_REFUND);
    this.energy += refund;
    this.towers.delete(id);
    if (this.selectedTowerId === id) this.selectedTowerId = null;
    return true;
  }

  /** Force-spawn a unit outside the normal wave schedule. For automated verification only. */
  debugSpawn(spec: import("./types").UnitSpec, pathId = 0, arc = 0) {
    const unit = spawnUnit(spec, pathId);
    unit.arc = arc;
    this.units.set(unit.id, unit);
    return unit;
  }

  setTargetPriority(id: number, p: TargetPriority) {
    const t = this.towers.get(id);
    if (t) t.targetPriority = p;
  }
  toggleInertPriority(id: number) {
    const t = this.towers.get(id);
    if (t) t.inertPriority = !t.inertPriority;
  }
  cycleTargetPriority(id: number) {
    const order: TargetPriority[] = ["first", "last", "nearest", "farthest", "strongest", "weakest"];
    const t = this.towers.get(id);
    if (!t) return;
    const idx = order.indexOf(t.targetPriority);
    t.targetPriority = order[(idx + 1) % order.length];
  }

  // ---------------------------------------------------------------- rounds

  startRound() {
    if (this.roundState !== "opening" && this.roundState !== "build") return;
    let earlyBonus = 0;
    if (this.roundState === "build" && this.buildPhaseRemainingMs > 0) {
      earlyBonus = Math.floor(this.buildPhaseRemainingMs / 1000) * EARLY_SEND_PER_SEC;
    }
    this.energy += earlyBonus;
    this.round += 1;
    this.currentRoundData = generateRound(this.round, this.map.paths.length);
    this.spawnCursor = 0;
    this.unitsSpawnedThisRound = 0;
    this.roundElapsedMs = 0;
    this.roundState = "active";
  }

  private beginBuildPhase() {
    this.roundState = "build";
    this.buildPhaseRemainingMs = BUILD_PHASE_S * 1000;
    const interest = Math.min(INTEREST_CAP, Math.floor(this.energy * INTEREST_RATE));
    this.energy += interest;
  }

  // ---------------------------------------------------------------- tick

  tick() {
    if (this.outcome) return;
    this.clockMs += TICK_MS;

    if (this.roundState === "build") {
      this.buildPhaseRemainingMs -= TICK_MS;
      if (this.buildPhaseRemainingMs <= 0) {
        this.buildPhaseRemainingMs = 0;
        this.startRound();
      }
    }

    if (this.roundState === "active") {
      this.tickActiveRound();
    }

    this.tickProjectiles();
    this.checkRoundClear();

    if (this.integrity <= 0) {
      this.integrity = 0;
      this.outcome = "defeat";
      this.roundState = "done";
    }
  }

  private spawnFromRound() {
    const data = this.currentRoundData;
    if (!data) return;
    while (this.spawnCursor < data.entries.length && data.entries[this.spawnCursor].atMs <= this.roundElapsedMs) {
      const entry = data.entries[this.spawnCursor++];
      const pathId = this.pathAssignCounter % this.map.paths.length;
      this.pathAssignCounter++;
      const unit = spawnUnit(entry.spec, pathId);
      this.units.set(unit.id, unit);
      this.unitsSpawnedThisRound++;
    }
  }

  private tickActiveRound() {
    this.roundElapsedMs += TICK_MS;
    this.spawnFromRound();

    // reset per-tick status, then re-apply from auras/zones/marks
    for (const u of this.units.values()) {
      u.slowMultiplier = 1;
      u.exciteBonus = 0;
      u.brittleBonus = 0;
      if (u.markUntilMs && u.markUntilMs <= this.clockMs) {
        u.markUntilMs = 0;
        u.markBonus = 0;
      }
      if (u.impactorSlowUntilMs && u.impactorSlowUntilMs <= this.clockMs) {
        u.impactorSlowUntilMs = 0;
        u.impactorSlowMult = 1;
      }
      if (u.revealUntilMs && u.revealUntilMs <= this.clockMs) {
        u.revealed = false;
        u.revealUntilMs = 0;
      }
    }

    this.applyAuras();
    this.applyFalloutZones();
    this.moveUnits();
    this.tickTowers();
  }

  private applyAuras() {
    for (const t of this.towers.values()) {
      if (t.type !== "catalyst" && t.type !== "moderator") continue;
      const stats = this.towerStats(t);
      for (const u of this.units.values()) {
        const p = this.unitPos(u);
        if (dist(t.x, t.y, p.x, p.y) > stats.range) continue;
        if (t.type === "catalyst") {
          if (u.traits.inert && !u.revealed) this.pushFx("reveal_pulse", p.x, p.y, 0.7);
          u.revealed = true;
          u.revealUntilMs = this.clockMs + stats.auraRevealLingerMs;
          u.exciteBonus = Math.max(u.exciteBonus, stats.auraExciteBonus);
        } else {
          const isBoss = u.kind === "boss";
          if (!isBoss) {
            const mult = u.traits.heavy ? stats.auraSlowHeavyMult : stats.auraSlowMult;
            u.slowMultiplier = Math.min(u.slowMultiplier, mult);
          }
          u.brittleBonus = Math.max(u.brittleBonus, stats.auraBrittleBonus);
        }
      }
    }
  }

  private applyFalloutZones() {
    this.falloutZones = this.falloutZones.filter((z) => z.untilMs > this.clockMs);
    for (const z of this.falloutZones) {
      for (const u of this.units.values()) {
        const p = this.unitPos(u);
        if (dist(z.x, z.y, p.x, p.y) > z.radius) continue;
        if (u.traits.inert && !u.revealed) this.pushFx("reveal_pulse", p.x, p.y, 0.6);
        u.revealed = true;
        u.revealUntilMs = Math.max(u.revealUntilMs, this.clockMs + 900);
        const result = applyDamage(u, z.dmgPerSec * TICK_S, "nuclear", 1, 0);
        this.resolveDamageResult(u, result, p.x, p.y, "nuclear");
      }
    }
  }

  unitPos(u: MatterUnit): { x: number; y: number } {
    const path = this.map.paths[u.pathId];
    return pointAtArc(path, u.arc).pos;
  }

  private moveUnits() {
    for (const u of Array.from(this.units.values())) {
      const path = this.map.paths[u.pathId];
      const effSpeed = u.baseSpeed * u.slowMultiplier * (u.impactorSlowUntilMs > this.clockMs ? u.impactorSlowMult : 1);
      u.arc += effSpeed * TICK_S;
      if (u.arc >= path.totalLen) {
        const p = path.collectorPos;
        this.integrity -= leakValue(u);
        this.pushFx("collector_leak", p.x, p.y);
        this.pushSfx("leak_alarm");
        this.units.delete(u.id);
      }
    }
  }

  // ---------------------------------------------------------------- towers / firing

  private tickTowers() {
    for (const t of this.towers.values()) {
      if (t.type === "catalyst" || t.type === "moderator") continue;
      const stats = this.towerStats(t);
      if (t.cooldownMs > 0) t.cooldownMs -= TICK_MS;

      const targets = this.findTargets(t, stats);
      if (targets.length > 0) {
        const angle = Math.atan2(targets[0].pos.y - t.y, targets[0].pos.x - t.x);
        t.headAngle = angle;
      }
      if (t.cooldownMs <= 0 && targets.length > 0) {
        this.fireTower(t, stats, targets);
        t.cooldownMs += 1000 / stats.fireRate;
      }
    }
  }

  private findTargets(t: TowerInstance, stats: TowerLiveStats): Array<{ unit: MatterUnit; pos: { x: number; y: number } }> {
    const valid: Array<{ unit: MatterUnit; pos: { x: number; y: number }; d: number }> = [];
    for (const u of this.units.values()) {
      const p = this.unitPos(u);
      const d = dist(t.x, t.y, p.x, p.y);
      if (d > stats.range) continue;
      const canSee = !u.traits.inert || u.revealed || stats.selfDetect;
      if (!canSee) continue;
      const canReach = !(u.traits.heavy && stats.damageType === "energy") || stats.energyBypassesHeavy;
      if (!canReach) continue;
      valid.push({ unit: u, pos: p, d });
    }
    if (valid.length === 0) return [];

    const hpMetric = (u: MatterUnit) => (u.traits.bonded ? u.bondPool ?? 0 : u.electrons);
    const cmp = (a: typeof valid[0], b: typeof valid[0]): number => {
      let diff = 0;
      switch (t.targetPriority) {
        case "first":
          diff = b.unit.arc - a.unit.arc;
          break;
        case "last":
          diff = a.unit.arc - b.unit.arc;
          break;
        case "nearest":
          diff = a.d - b.d;
          break;
        case "farthest":
          diff = b.d - a.d;
          break;
        case "strongest":
          diff = hpMetric(b.unit) - hpMetric(a.unit);
          break;
        case "weakest":
          diff = hpMetric(a.unit) - hpMetric(b.unit);
          break;
      }
      if (Math.abs(diff) < 1e-9) return b.unit.arc - a.unit.arc;
      return diff;
    };

    let pool = valid;
    if (t.inertPriority) {
      const inertVisible = valid.filter((v) => v.unit.traits.inert);
      if (inertVisible.length > 0) pool = inertVisible;
    }
    pool.sort(cmp);
    const n = Math.max(1, stats.multiShot);
    return pool.slice(0, n).map((v) => ({ unit: v.unit, pos: v.pos }));
  }

  private fireTower(t: TowerInstance, stats: TowerLiveStats, targets: Array<{ unit: MatterUnit; pos: { x: number; y: number } }>) {
    this.pushSfx(t.type === "reactor" ? "nuclear_crack" : "shot_strip");
    this.pushFx(this.muzzleFx(stats.damageType), t.x, t.y, 0.8);
    t.fireFlashUntilMs = this.clockMs + 220;

    for (const target of targets) {
      const angle = Math.atan2(target.pos.y - t.y, target.pos.x - t.x);
      const speed = t.type === "reactor" ? 260 : t.type === "beam" ? 620 : 420;
      const proj: Projectile = {
        id: this.nextProjectileId++,
        fromTowerId: t.id,
        damageType: stats.damageType ?? "energy",
        x: t.x,
        y: t.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        targetUnitId: target.unit.id,
        damage: stats.damage,
        speed,
        splashRadius: stats.splashRadius,
        pierce: stats.pierceExtra,
        bondMultiplier: stats.bondMultiplier,
        heavyBonus: stats.heavyBonus,
        sourceBranchEffect: t.type,
        spawnAt: this.clockMs,
        maxLifeMs: 2200,
        hitUnitIds: new Set(),
      };
      this.projectiles.push(proj);
    }
  }

  private muzzleFx(dt: DamageType | null): string {
    if (dt === "kinetic") return "muzzle_kinetic";
    if (dt === "nuclear") return "muzzle_nuclear";
    return "muzzle_energy";
  }

  // ---------------------------------------------------------------- projectiles

  private tickProjectiles() {
    if (this.projectiles.length === 0) return;
    const remaining: Projectile[] = [];
    for (const proj of this.projectiles) {
      const age = this.clockMs - proj.spawnAt;
      if (age > proj.maxLifeMs) continue;

      const target = proj.targetUnitId != null ? this.units.get(proj.targetUnitId) : undefined;
      if (target) {
        const p = this.unitPos(target);
        const dx = p.x - proj.x;
        const dy = p.y - proj.y;
        const d = Math.hypot(dx, dy);
        if (d > 1e-3) {
          proj.vx = (dx / d) * proj.speed;
          proj.vy = (dy / d) * proj.speed;
        }
        if (d <= Math.max(10, proj.speed * TICK_S * 1.2)) {
          this.impact(proj, target, p.x, p.y);
          continue;
        }
      }
      proj.x += proj.vx * TICK_S;
      proj.y += proj.vy * TICK_S;
      if (proj.x < -20 || proj.x > BOARD_X1 + 20 || proj.y < -20 || proj.y > BOARD_Y1 + 20) continue;
      remaining.push(proj);
    }
    this.projectiles = remaining;
  }

  private impact(proj: Projectile, primary: MatterUnit, x: number, y: number) {
    const tower = this.towers.get(proj.fromTowerId);
    const stats = tower ? this.towerStats(tower) : null;

    this.pushFx(this.stripFx(proj.damageType), x, y, 0.8);

    const hit = (u: MatterUnit) => {
      const p = this.unitPos(u);
      const result = applyDamage(u, proj.damage, proj.damageType, proj.bondMultiplier, proj.heavyBonus, stats?.energyBypassesHeavy ?? false);
      this.resolveDamageResult(u, result, p.x, p.y, proj.damageType);
      return result;
    };

    hit(primary);

    // Emitter CHARGED splash
    if (stats?.chargedSplash) {
      for (const u of this.units.values()) {
        if (u.id === primary.id) continue;
        const p = this.unitPos(u);
        if (dist(x, y, p.x, p.y) <= stats.chargedSplash) {
          const r = applyDamage(u, Math.max(1, Math.round(proj.damage * 0.5)), proj.damageType, proj.bondMultiplier, proj.heavyBonus, stats?.energyBypassesHeavy ?? false);
          this.resolveDamageResult(u, r, p.x, p.y, proj.damageType);
        }
      }
    }

    // Ionizer OVERCHARGE arc
    if (stats?.arcBonus) {
      let best: MatterUnit | null = null;
      let bestD = 60;
      for (const u of this.units.values()) {
        if (u.id === primary.id) continue;
        const p = this.unitPos(u);
        const d = dist(x, y, p.x, p.y);
        if (d < bestD) {
          bestD = d;
          best = u;
        }
      }
      if (best) hit(best);
    }

    // Reactor: always AoE via splashRadius (base + Chain branch)
    if (tower?.type === "reactor" && stats?.splashRadius) {
      for (const u of this.units.values()) {
        if (u.id === primary.id) continue;
        const p = this.unitPos(u);
        if (dist(x, y, p.x, p.y) <= stats.splashRadius) hit(u);
      }
      if (stats.falloutZone) {
        this.falloutZones.push({ x, y, radius: stats.falloutRadius, untilMs: this.clockMs + stats.falloutDurationMs, dmgPerSec: stats.falloutDamage });
      }
    }

    // Cleaver REND pierce — hit up to `pierce` more units beyond primary, roughly along the shot line
    if (stats?.pierceExtra) {
      const angle = Math.atan2(proj.vy, proj.vx);
      let hitCount = 0;
      for (const u of this.units.values()) {
        if (hitCount >= (stats.pierceExtra ?? 0)) break;
        if (u.id === primary.id) continue;
        const p = this.unitPos(u);
        const d = dist(x, y, p.x, p.y);
        if (d > 70) continue;
        const ang2 = Math.atan2(p.y - y, p.x - x);
        let da = Math.abs(ang2 - angle);
        if (da > Math.PI) da = Math.PI * 2 - da;
        if (da < 0.6) {
          hit(u);
          hitCount++;
        }
      }
    }

    // Cleaver IMPACTOR: splash on cracked heavy + brief slow on hit unit
    if (stats?.impactorSplash && primary.traits.heavy) {
      for (const u of this.units.values()) {
        if (u.id === primary.id) continue;
        const p = this.unitPos(u);
        if (dist(x, y, p.x, p.y) <= (stats.impactorSplash ?? 0)) hit(u);
      }
    }
    if (stats?.impactorSlow) {
      primary.impactorSlowUntilMs = this.clockMs + 1000;
      primary.impactorSlowMult = 0.7;
    }

    // Beam LANCE: pierce the whole lane along the fire angle
    if (stats?.lanceWholeLine) {
      const angle = Math.atan2(proj.vy, proj.vx);
      for (const u of this.units.values()) {
        if (u.id === primary.id) continue;
        if (!this.units.has(u.id)) continue;
        const p = this.unitPos(u);
        const d = dist(proj.x, proj.y, p.x, p.y);
        if (d > (tower ? this.towerStats(tower).range : 0) + 20) continue;
        const ang2 = Math.atan2(p.y - proj.y, p.x - proj.x);
        let da = Math.abs(ang2 - angle);
        if (da > Math.PI) da = Math.PI * 2 - da;
        if (da < 0.05) hit(u);
      }
    }

    // Beam DISRUPTOR: mark target for bonus damage from everything
    if (stats?.markOnHit && this.units.has(primary.id)) {
      primary.markBonus = 1;
      primary.markUntilMs = this.clockMs + 2000;
    }
  }

  private stripFx(dt: DamageType): string {
    if (dt === "kinetic") return "strip_spark_kinetic";
    if (dt === "nuclear") return "strip_spark_nuclear";
    return "strip_spark_energy";
  }

  /** Handle the fallout of a damage application: fragments, decay particles, neutralize/bounty. */
  private resolveDamageResult(u: MatterUnit, result: ReturnType<typeof applyDamage>, x: number, y: number, dt: DamageType) {
    if (result.shedAtoms > 0) {
      for (let i = 0; i < result.shedAtoms; i++) {
        const spec = freedAtomSpec(u.clusterAtomElectrons ?? 1, u.traits.inert, u.baseSpeed);
        const frag = spawnUnit(spec, u.pathId);
        frag.arc = u.arc;
        this.units.set(frag.id, frag);
      }
      this.pushFx("bond_snap", x, y);
      this.pushSfx("bond_snap");
    }
    if (result.becameFreeAtom) {
      this.pushFx("bond_snap", x, y);
    }
    if (result.decayParticles.length > 0) {
      for (const kind of result.decayParticles) {
        const electrons = kind === "alpha" ? 6 : 2;
        const spec = {
          kind: "atom" as const,
          traits: { bonded: false, heavy: false, inert: u.traits.inert },
          electrons,
          speed: 44 + (kind === "beta" ? 20 : 0),
        };
        const frag = spawnUnit(spec, u.pathId);
        frag.arc = u.arc;
        this.units.set(frag.id, frag);
      }
      this.pushFx("split_flash", x, y, u.kind === "boss" ? 1.6 : 1);
      this.pushSfx("nuclear_crack");
    }
    if (result.neutralized) {
      this.energy += u.bounty;
      this.score += u.bounty;
      this.units.delete(u.id);
      this.pushFx("neutralize_burst", x, y, u.kind === "boss" ? 1.8 : 1);
      this.pushSfx("neutralize_chime");
    }
    void dt;
  }

  // ---------------------------------------------------------------- round clear / victory

  private checkRoundClear() {
    if (this.roundState !== "active") return;
    const data = this.currentRoundData;
    if (!data) return;
    if (this.spawnCursor >= data.entries.length && this.units.size === 0) {
      this.roundState = "cleared";
      const bonus = ROUND_CLEAR_BASE + ROUND_CLEAR_PER_ROUND * this.round;
      this.energy += bonus;
      this.score += 100 * this.round;
      if (this.round >= TOTAL_ROUNDS) {
        this.score += 250 * Math.max(0, this.integrity);
        this.outcome = "victory";
        this.roundState = "done";
      } else {
        this.beginBuildPhase();
      }
    }
  }

}
