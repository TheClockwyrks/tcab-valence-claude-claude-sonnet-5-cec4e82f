import type { Branch, DamageType, TowerId } from "./types";
import { UPGRADE_II_MULT, UPGRADE_III_MULT } from "./constants";

export interface TowerLiveStats {
  cost: number;
  range: number;
  fireRate: number;
  damage: number;
  damageType: DamageType | null;
  bondMultiplier: number;
  heavyBonus: number;
  splashRadius: number;
  pierceExtra: number;
  lanceWholeLine: boolean;
  multiShot: number;
  selfDetect: boolean;
  arcBonus: boolean;
  chargedSplash: number;
  markOnHit: boolean;
  energyBypassesHeavy: boolean;
  impactorSplash: number;
  impactorSlow: boolean;
  auraReveal: boolean;
  auraRevealLingerMs: number;
  auraExciteBonus: number;
  auraSlowMult: number;
  auraSlowHeavyMult: number;
  auraBrittleBonus: number;
  falloutZone: boolean;
  falloutRadius: number;
  falloutDamage: number;
  falloutDurationMs: number;
}

export const TOWER_BASE_COST: Record<TowerId, number> = {
  emitter: 70,
  ionizer: 105,
  cleaver: 150,
  reactor: 240,
  beam: 300,
  catalyst: 165,
  moderator: 150,
};

export const TOWER_NAME: Record<TowerId, string> = {
  emitter: "Emitter",
  ionizer: "Ionizer",
  cleaver: "Cleaver",
  reactor: "Reactor",
  beam: "Beam",
  catalyst: "Catalyst",
  moderator: "Moderator",
};

export const TOWER_DAMAGE_TYPE: Record<TowerId, DamageType | null> = {
  emitter: "energy",
  ionizer: "energy",
  cleaver: "kinetic",
  reactor: "nuclear",
  beam: "energy",
  catalyst: null,
  moderator: null,
};

export const BRANCH_NAME: Record<TowerId, Record<"A" | "B", string>> = {
  emitter: { A: "CHARGED", B: "SPREAD" },
  ionizer: { A: "ARRAY", B: "OVERCHARGE" },
  cleaver: { A: "REND", B: "IMPACTOR" },
  reactor: { A: "CHAIN", B: "FALLOUT" },
  beam: { A: "LANCE", B: "DISRUPTOR" },
  catalyst: { A: "BROAD", B: "REAGENT" },
  moderator: { A: "CRYOSTAT", B: "CONTAINMENT" },
};

export const TOWER_BLURB: Record<TowerId, string> = {
  emitter: "Cheap rapid energy. Chips bonds and strips atoms; does nothing to heavies.",
  ionizer: "Rapid energy stripper — the workhorse vs swarms. Cannot touch heavies.",
  cleaver: "Kinetic: x2 dmg to bonds (fastest opener) and damages heavies. Short range.",
  reactor: "Nuclear area burst. Hits everything in its radius, heavies included.",
  beam: "Long-range energy lance, big single hit. Sees inert matter natively.",
  catalyst: "Aura: reveals inert matter and excites everything in its field (+dmg/hit).",
  moderator: "Aura: slows matter in its field. Heavies resist; the boss is immune.",
};

function base(type: TowerId): TowerLiveStats {
  return {
    cost: TOWER_BASE_COST[type],
    range: 0,
    fireRate: 0,
    damage: 0,
    damageType: TOWER_DAMAGE_TYPE[type],
    bondMultiplier: 1,
    heavyBonus: 0,
    splashRadius: 0,
    pierceExtra: 0,
    lanceWholeLine: false,
    multiShot: 1,
    selfDetect: false,
    arcBonus: false,
    chargedSplash: 0,
    markOnHit: false,
    energyBypassesHeavy: false,
    impactorSplash: 0,
    impactorSlow: false,
    auraReveal: false,
    auraRevealLingerMs: 0,
    auraExciteBonus: 0,
    auraSlowMult: 1,
    auraSlowHeavyMult: 1,
    auraBrittleBonus: 0,
    falloutZone: false,
    falloutRadius: 0,
    falloutDamage: 0,
    falloutDurationMs: 0,
  };
}

export function getTowerStats(type: TowerId, tier: 1 | 2 | 3, branch: Branch): TowerLiveStats {
  const s = base(type);
  const tierBump = tier >= 2 ? 1 : 0;

  switch (type) {
    case "emitter":
      s.range = 100;
      s.fireRate = 1.8;
      s.damage = 1;
      break;
    case "ionizer":
      s.range = 110;
      s.fireRate = 3.0;
      s.damage = 1;
      break;
    case "cleaver":
      s.range = 88;
      s.fireRate = 1.2;
      s.damage = 2;
      s.bondMultiplier = 2;
      break;
    case "reactor":
      s.range = 118;
      s.fireRate = 0.6;
      s.damage = 2;
      s.splashRadius = 40;
      break;
    case "beam":
      s.range = 200;
      s.fireRate = 0.85;
      s.damage = 4;
      s.selfDetect = true;
      break;
    case "catalyst":
      s.range = 120;
      s.auraReveal = true;
      s.auraRevealLingerMs = 2000;
      s.auraExciteBonus = 1;
      break;
    case "moderator":
      s.range = 120;
      s.auraSlowMult = 0.55;
      s.auraSlowHeavyMult = 0.78;
      break;
  }

  if (tierBump) {
    if (s.damageType) {
      s.range += 12;
      s.fireRate *= 1.15;
      s.damage += 1;
    } else {
      s.range += 14;
    }
  }

  if (tier >= 3 && branch) {
    applyBranch(type, branch, s);
  }

  return s;
}

function applyBranch(type: TowerId, branch: "A" | "B", s: TowerLiveStats) {
  switch (type) {
    case "emitter":
      if (branch === "A") {
        s.damage += 2;
        s.chargedSplash = 30;
      } else {
        s.multiShot = 3;
        s.range += 25;
      }
      break;
    case "ionizer":
      if (branch === "A") {
        s.fireRate *= 1.5;
        s.range += 20;
        s.selfDetect = true;
      } else {
        s.damage += 1;
        s.arcBonus = true;
      }
      break;
    case "cleaver":
      if (branch === "A") {
        s.pierceExtra = 2;
        s.bondMultiplier = 3;
      } else {
        s.heavyBonus = 3;
        s.impactorSplash = 46;
        s.impactorSlow = true;
      }
      break;
    case "reactor":
      if (branch === "A") {
        s.splashRadius += 34;
      } else {
        s.falloutZone = true;
        s.falloutRadius = 46;
        s.falloutDamage = 3;
        s.falloutDurationMs = 3000;
      }
      break;
    case "beam":
      if (branch === "A") {
        s.lanceWholeLine = true;
        s.damage += 1;
      } else {
        s.heavyBonus = 2;
        s.markOnHit = true;
        s.energyBypassesHeavy = true;
      }
      break;
    case "catalyst":
      if (branch === "A") {
        s.range += 30;
        s.auraRevealLingerMs = 4000;
      } else {
        s.auraExciteBonus = 2;
      }
      break;
    case "moderator":
      if (branch === "A") {
        s.auraSlowMult = 0.4;
        s.auraSlowHeavyMult = 0.6;
      } else {
        s.auraSlowMult = 0.48;
        s.auraBrittleBonus = 1;
      }
      break;
  }
}

export function buildCost(type: TowerId): number {
  return TOWER_BASE_COST[type];
}

export function upgradeCost(type: TowerId, toTier: 2 | 3): number {
  const b = TOWER_BASE_COST[type];
  return Math.round(b * (toTier === 2 ? UPGRADE_II_MULT : UPGRADE_III_MULT));
}
