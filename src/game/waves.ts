import type { RoundSpawnEntry, UnitSpec } from "./types";
import { noTraits, speedForElectrons } from "./matter";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function electronWindow(r: number): [number, number] {
  const maxE = Math.max(2, Math.min(6, Math.round(1 + r * 0.27)));
  let minE = 1;
  if (r >= 17) minE = 3;
  else if (r >= 11) minE = 2;
  minE = Math.min(minE, maxE);
  return [minE, maxE];
}

function pickElectrons(rand: () => number, r: number): number {
  const [minE, maxE] = electronWindow(r);
  if (maxE <= minE) return maxE;
  const t = Math.pow(rand(), 0.55);
  return Math.round(minE + t * (maxE - minE));
}

function atomSpec(rand: () => number, r: number): UnitSpec {
  const e = pickElectrons(rand, r);
  return { kind: "atom", traits: noTraits(), electrons: e, speed: speedForElectrons(e) };
}

function bondedSpec(rand: () => number, r: number, atomsBase: number, poolBase: number, inert: boolean): UnitSpec {
  const extraAtoms = Math.floor((r - 1) / 7);
  const atoms = atomsBase + extraAtoms;
  const pool = poolBase + Math.floor((r - 1) / 3) + extraAtoms * 2;
  const [, maxE] = electronWindow(r);
  const clusterE = Math.max(1, Math.min(6, maxE));
  const speed = inert ? 46 : atomsBase >= 4 ? 40 : 48;
  void rand;
  return {
    kind: "cluster",
    traits: { bonded: true, heavy: false, inert },
    electrons: clusterE,
    bondAtoms: atoms,
    bondPool: pool,
    speed,
  };
}

function isotopeSpec(r: number, inert: boolean): UnitSpec {
  const shells = 5 + Math.floor((r - 1) / 3);
  return {
    kind: "isotope",
    traits: { bonded: false, heavy: true, inert },
    electrons: shells,
    decaySteps: 2,
    speed: inert ? 40 : 36,
  };
}

function nobleSpec(rand: () => number, r: number): UnitSpec {
  const e = 3;
  void rand;
  void r;
  return { kind: "atom", traits: { bonded: false, heavy: false, inert: true }, electrons: e, speed: 60 };
}

export function bossSpec(roundNumber: number): UnitSpec {
  const shells = Math.round(26 + Math.max(0, roundNumber - 10) * 1.5);
  const steps = roundNumber >= 20 ? 9 : 6;
  return {
    kind: "boss",
    traits: { bonded: false, heavy: true, inert: false },
    electrons: shells,
    decaySteps: steps,
    speed: 28,
  };
}

interface PoolEntry {
  weight: number;
  make: (rand: () => number, r: number) => UnitSpec;
}

function buildPool(r: number): PoolEntry[] {
  const pool: PoolEntry[] = [{ weight: 60, make: atomSpec }];
  if (r >= 4) pool.push({ weight: Math.min(22, 6 + r), make: (rand, rr) => bondedSpec(rand, rr, 2, 4, false) });
  if (r >= 7) pool.push({ weight: Math.min(18, r), make: (rand, rr) => bondedSpec(rand, rr, 4, 10, false) });
  if (r >= 6) pool.push({ weight: Math.min(20, 4 + r), make: (rand, rr) => nobleSpec(rand, rr) });
  if (r >= 8) pool.push({ weight: Math.min(16, r), make: (_rand, rr) => isotopeSpec(rr, false) });
  if (r >= 14) pool.push({ weight: Math.min(14, r - 8), make: (rand, rr) => bondedSpec(rand, rr, 3, 8, true) });
  if (r >= 17) pool.push({ weight: Math.min(12, r - 12), make: (_rand, rr) => isotopeSpec(rr, true) });
  return pool;
}

export interface GeneratedRound {
  entries: RoundSpawnEntry[];
  durationMs: number;
  hasBoss: boolean;
}

export function generateRound(roundNumber: number, numPaths: number): GeneratedRound {
  const rand = mulberry32(roundNumber * 7919 + 13);
  const baseCount = Math.round(8 + 2 * roundNumber);
  const count = roundNumber > 13 ? Math.round(baseCount * 1.3) : baseCount;
  const pool = buildPool(roundNumber);
  const totalWeight = pool.reduce((a, p) => a + p.weight, 0);

  const specs: UnitSpec[] = [];
  for (let i = 0; i < count; i++) {
    let w = rand() * totalWeight;
    let chosen = pool[0];
    for (const p of pool) {
      if (w < p.weight) {
        chosen = p;
        break;
      }
      w -= p.weight;
    }
    specs.push(chosen.make(rand, roundNumber));
  }

  const hasBoss = roundNumber === 10 || roundNumber === 20;
  const spawnGapMs = 480;
  const durationMs = Math.max(4000, count * spawnGapMs + 2000);

  const entries: RoundSpawnEntry[] = [];
  specs.forEach((spec, i) => {
    entries.push({ atMs: 400 + i * spawnGapMs, spec });
  });

  if (hasBoss) {
    const bossAt = Math.round(durationMs * 0.45);
    entries.push({ atMs: bossAt, spec: bossSpec(roundNumber) });
    entries.sort((a, b) => a.atMs - b.atMs);
  }

  void numPaths;
  return { entries, durationMs: entries[entries.length - 1].atMs + 1500, hasBoss };
}
