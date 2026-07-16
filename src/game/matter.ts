import type { MatterUnit, Traits, UnitSpec } from "./types";

export const FREED_ATOM_SPEED_CAP = 130;

export function speedForElectrons(e: number): number {
  const t = (Math.max(1, Math.min(6, e)) - 1) / 5;
  return 112 - t * (112 - 44);
}

export function bountyForElectrons(e: number): number {
  return Math.round(2 + (e - 1) * 1.2);
}

export function atomRadius(e: number): number {
  return 7 + Math.min(6, e) * 1.1;
}

export function noTraits(): Traits {
  return { bonded: false, heavy: false, inert: false };
}

/** A fixed decay chain alternating beta/alpha, starting with beta, `steps` long. */
export function makeDecayChain(steps: number): Array<"alpha" | "beta"> {
  const chain: Array<"alpha" | "beta"> = [];
  for (let i = 0; i < steps; i++) chain.push(i % 2 === 0 ? "beta" : "alpha");
  return chain;
}

let unitIdCounter = 1;
export function resetUnitIdCounter() {
  unitIdCounter = 1;
}

function decayThresholds(maxHp: number, steps: number): number[] {
  const out: number[] = [];
  for (let i = 1; i <= steps; i++) out.push((maxHp * (steps + 1 - i)) / (steps + 1));
  return out;
}

export function spawnUnit(spec: UnitSpec, pathId: number): MatterUnit {
  const id = unitIdCounter++;
  const traits: Traits = { ...spec.traits };
  const base: MatterUnit = {
    id,
    kind: spec.kind,
    traits,
    pathId,
    arc: 0,
    baseSpeed: spec.speed,
    radius: 10,
    electrons: spec.electrons,
    electronsMax: spec.electrons,
    revealed: false,
    revealUntilMs: 0,
    slowMultiplier: 1,
    exciteBonus: 0,
    brittleBonus: 0,
    markBonus: 0,
    markUntilMs: 0,
    impactorSlowUntilMs: 0,
    impactorSlowMult: 1,
    bounty: 0,
    displayName: "",
  };

  if (traits.bonded) {
    const atoms = spec.bondAtoms ?? 2;
    base.bondPool = spec.bondPool ?? 4;
    base.bondPoolMax = base.bondPool;
    base.clusterAtomsRemaining = atoms;
    base.clusterAtomElectrons = spec.electrons;
    base.fragmentThresholds = [];
    for (let i = 1; i < atoms; i++) base.fragmentThresholds.push((base.bondPoolMax! * (atoms - i)) / atoms);
    base.radius = 9 + atoms * 2.4;
    base.bounty = atoms >= 4 ? 10 : atoms === 3 ? 12 : 5;
    base.leakFixed = atoms >= 4 ? 2 : atoms === 3 ? 2 : 1;
    base.displayName = atoms >= 4 ? "Polymer" : atoms === 3 ? "Chelate" : "Dimer";
  } else if (traits.heavy && spec.kind === "boss") {
    const steps = spec.decaySteps ?? 6;
    base.decayChain = makeDecayChain(steps);
    (base as any)._decayThresholds = decayThresholds(spec.electrons, steps);
    base.radius = 26;
    base.bounty = 140;
    base.leakFixed = 12;
    base.displayName = "Macromass";
  } else if (traits.heavy) {
    const steps = spec.decaySteps ?? 2;
    base.decayChain = makeDecayChain(steps);
    (base as any)._decayThresholds = decayThresholds(spec.electrons, steps);
    base.radius = 15;
    base.bounty = 12;
    base.leakFixed = 3;
    base.displayName = traits.inert ? "Shroud" : "Isotope";
    if (traits.inert) base.bounty = 16;
  } else {
    base.radius = atomRadius(spec.electrons);
    base.bounty = bountyForElectrons(spec.electrons);
    base.displayName = traits.inert ? "Noble" : "Atom";
  }

  return base;
}

export interface DamageResult {
  amountApplied: number;
  neutralized: boolean;
  shedAtoms: number;
  decayParticles: Array<"alpha" | "beta">;
  becameFreeAtom: boolean;
}

/** Apply `rawAmount` of `damageType` to `unit`, mutating it in place. Returns what happened. */
export function applyDamage(
  unit: MatterUnit,
  rawAmount: number,
  damageType: "energy" | "kinetic" | "nuclear",
  bondMultiplier: number,
  heavyBonus: number,
  energyBypassesHeavy = false
): DamageResult {
  const result: DamageResult = { amountApplied: 0, neutralized: false, shedAtoms: 0, decayParticles: [], becameFreeAtom: false };
  if (unit.traits.heavy && damageType === "energy" && !energyBypassesHeavy) return result;

  const flatBonus = unit.exciteBonus + unit.brittleBonus + unit.markBonus;
  let amount = rawAmount + flatBonus + (unit.traits.heavy ? heavyBonus : 0);
  if (amount <= 0) amount = 0.01;

  if (unit.traits.bonded && (unit.bondPool ?? 0) > 0) {
    const mult = damageType === "kinetic" ? bondMultiplier : 1;
    const dmg = amount * mult;
    result.amountApplied = dmg;
    unit.bondPool = (unit.bondPool ?? 0) - dmg;
    while (unit.fragmentThresholds && unit.fragmentThresholds.length && unit.bondPool <= unit.fragmentThresholds[0]) {
      unit.fragmentThresholds.shift();
      unit.clusterAtomsRemaining = (unit.clusterAtomsRemaining ?? 1) - 1;
      result.shedAtoms++;
    }
    if (unit.bondPool <= 0) {
      unit.traits.bonded = false;
      unit.electrons = unit.clusterAtomElectrons ?? 1;
      unit.electronsMax = unit.electrons;
      unit.bondPool = 0;
      unit.radius = atomRadius(unit.electrons);
      unit.baseSpeed = Math.min(unit.baseSpeed * 1.15, FREED_ATOM_SPEED_CAP);
      unit.kind = "atom";
      unit.bounty = bountyForElectrons(unit.electrons);
      unit.displayName = unit.traits.inert ? "Noble" : "Atom";
      result.becameFreeAtom = true;
    }
    return result;
  }

  result.amountApplied = amount;
  unit.electrons -= amount;

  const thresholds: number[] | undefined = (unit as any)._decayThresholds;
  if (unit.traits.heavy && unit.decayChain && thresholds) {
    while (thresholds.length && unit.electrons <= thresholds[0]) {
      thresholds.shift();
      const p = unit.decayChain.shift();
      if (p) result.decayParticles.push(p);
    }
  }

  if (unit.electrons <= 0) {
    if (unit.decayChain && unit.decayChain.length) {
      result.decayParticles.push(...unit.decayChain);
      unit.decayChain = [];
    }
    result.neutralized = true;
  }
  return result;
}

export function fragmentSpec(parentInert: boolean, kind: "alpha" | "beta"): UnitSpec {
  const electrons = kind === "alpha" ? 6 : 2;
  return {
    kind: "atom",
    traits: { bonded: false, heavy: false, inert: parentInert },
    electrons,
    speed: speedForElectrons(electrons),
  };
}

export function leakValue(unit: MatterUnit): number {
  if (unit.kind === "atom") return Math.max(0, Math.round(unit.electrons));
  return unit.leakFixed ?? 0;
}

export function freedAtomSpec(electrons: number, inert: boolean, speed: number): UnitSpec {
  return {
    kind: "atom",
    traits: { bonded: false, heavy: false, inert },
    electrons,
    speed: Math.min(speed * 1.15, FREED_ATOM_SPEED_CAP),
  };
}
