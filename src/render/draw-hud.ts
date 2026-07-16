import type { App } from "../game/app";
import type { Simulation } from "../game/simulation";
import { PALETTE } from "./palette";
import { drawButton, drawPanel, drawText, UiFrame } from "./ui";
import { Sprites } from "./assets";
import {
  BUILD_PHASE_S,
  PANEL_X0,
  PANEL_X1,
  PANEL_Y0,
  PANEL_Y1,
  STAGE_W,
  STATUS_BAR_H,
  TOTAL_ROUNDS,
} from "../game/constants";
import { BRANCH_NAME, buildCost, getTowerStats, TOWER_BLURB, TOWER_DAMAGE_TYPE, TOWER_NAME, upgradeCost } from "../game/towers";
import { DAMAGE_TOWERS, SUPPORT_TOWERS, type TowerId } from "../game/types";

const DAMAGE_COLOR: Record<string, string> = { energy: PALETTE.energyDmg, kinetic: PALETTE.kineticDmg, nuclear: PALETTE.nuclearDmg };
const TOWER_COLOR: Record<TowerId, string> = {
  emitter: PALETTE.emitter,
  ionizer: PALETTE.energyDmg,
  cleaver: PALETTE.kineticDmg,
  reactor: PALETTE.nuclearDmg,
  beam: PALETTE.beam,
  catalyst: PALETTE.catalyst,
  moderator: PALETTE.moderator,
};

export function drawStatusBar(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App) {
  drawPanel(ctx, 0, 0, STAGE_W, STATUS_BAR_H, PALETTE.panel);
  ctx.strokeStyle = "#000";
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.moveTo(0, STATUS_BAR_H - 0.5);
  ctx.lineTo(STAGE_W, STATUS_BAR_H - 0.5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const sim = app.sim;
  if (!sim) return;

  // energy
  ctx.drawImage(Sprites.icons.energy, 16, 18, 20, 20);
  drawText(ctx, `${Math.floor(sim.energy)}`, 42, 33, { size: 16, color: PALETTE.energy, weight: 700 });

  // integrity
  const lowIntegrity = sim.integrity <= 25;
  ctx.drawImage(Sprites.icons.integrity, 150, 18, 20, 20);
  drawText(ctx, `${Math.max(0, Math.floor(sim.integrity))}`, 176, 33, {
    size: 16,
    color: lowIntegrity ? PALETTE.alert : PALETTE.integrity,
    weight: 700,
  });

  // round indicator
  const cx = STAGE_W / 2;
  drawText(ctx, `ROUND ${Math.max(1, sim.round)} / ${TOTAL_ROUNDS}`, cx, 24, { size: 15, color: PALETTE.textPrimary, align: "center", weight: 700 });
  let sub = "";
  if (app.inPlacePaused) sub = "PAUSED";
  else if (sim.roundState === "opening") sub = "OPENING BUILD — PRESS START";
  else if (sim.roundState === "build") sub = `NEXT ROUND IN ${Math.ceil(sim.buildPhaseRemainingMs / 1000)}s`;
  else if (sim.roundState === "active") sub = `${sim.units.size} MATTER ON BOARD`;
  else if (sim.roundState === "cleared") sub = "ROUND CLEARED";
  drawText(ctx, sub, cx, 42, { size: 11, color: app.inPlacePaused ? PALETTE.alert : PALETTE.textSecondary, align: "center" });

  // global controls
  const bx = STAGE_W - 190;
  drawButton(ctx, ui, "speed", bx, 10, 54, 36, `${app.speedMultiplier}x`, { active: false });
  drawButton(ctx, ui, "pause", bx + 62, 10, 54, 36, app.inPlacePaused ? "RESUME" : "PAUSE", { active: app.inPlacePaused, fontSize: 10 });
  drawButton(ctx, ui, "mute", bx + 124, 10, 54, 36, app.muted ? "MUTED" : "SOUND", { active: app.muted, fontSize: 10 });
}

function towerInfoLines(type: TowerId, tier: 1 | 2 | 3, branch: "A" | "B" | null): string[] {
  const s = getTowerStats(type, tier, branch);
  const lines: string[] = [];
  if (s.damageType) {
    lines.push(`${s.damageType.toUpperCase()} DAMAGE   RANGE ${Math.round(s.range)}`);
    lines.push(`RATE ${s.fireRate.toFixed(2)}/s   DMG ${s.damage.toFixed(1)}`);
    if (s.bondMultiplier > 1) lines.push(`BOND DMG x${s.bondMultiplier}`);
    if (s.splashRadius) lines.push(`SPLASH RADIUS ${Math.round(s.splashRadius)}`);
    if (s.selfDetect) lines.push(`DETECTS INERT MATTER`);
    if (s.heavyBonus) lines.push(`+${s.heavyBonus} DMG VS HEAVY`);
  } else {
    lines.push(`AURA   RANGE ${Math.round(s.range)}`);
    if (type === "catalyst") lines.push(`REVEALS INERT, +${s.auraExciteBonus} DMG/HIT IN FIELD`);
    if (type === "moderator") lines.push(`SLOWS TO x${s.auraSlowMult.toFixed(2)} (HEAVY x${s.auraSlowHeavyMult.toFixed(2)})`);
  }
  return lines;
}

function drawShop(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App, sim: Simulation): TowerId | null {
  drawText(ctx, "SHOP", PANEL_X0 + 14, 74, { size: 11, color: PALETTE.textTertiary, weight: 700 });
  let y = 82;
  let hovered: TowerId | null = null;
  const all: TowerId[] = [...DAMAGE_TOWERS, ...SUPPORT_TOWERS];
  for (let i = 0; i < all.length; i++) {
    const type = all[i];
    const cost = buildCost(type);
    const affordable = sim.energy >= cost;
    const active = app.heldTowerType === type;
    const rowH = 38;
    const isHover = drawButton(ctx, ui, "shop", PANEL_X0 + 10, y, 260, rowH - 4, "", {
      active,
      disabled: !affordable,
      accent: TOWER_COLOR[type],
      data: type,
    });
    const icon = Sprites.icons.towers[type];
    ctx.drawImage(icon, PANEL_X0 + 18, y + (rowH - 4) / 2 - 10, 20, 20);
    drawText(ctx, `${i + 1} ${TOWER_NAME[type]}`, PANEL_X0 + 46, y + 15, { size: 12, color: active ? PALETTE.void : PALETTE.textPrimary, weight: 600 });
    drawText(ctx, `${cost}`, PANEL_X0 + 258, y + 15, {
      size: 12,
      color: active ? PALETTE.void : affordable ? PALETTE.energy : PALETTE.textTertiary,
      align: "right",
      weight: 700,
    });
    if (isHover) hovered = type;
    y += rowH;
  }
  return hovered;
}

function drawInspector(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App, sim: Simulation, top: number, bottom: number) {
  const height = bottom - top;
  drawPanel(ctx, PANEL_X0 + 6, top, 268, height, "#0d131b");

  if (app.hoveredShop) {
    const type = app.hoveredShop;
    drawText(ctx, TOWER_NAME[type].toUpperCase(), PANEL_X0 + 16, top + 20, { size: 13, weight: 700, color: TOWER_COLOR[type] });
    drawWrapped(ctx, TOWER_BLURB[type], PANEL_X0 + 16, top + 38, 248, 13);
    let ly = top + 80;
    for (const line of towerInfoLines(type, 1, null)) {
      drawText(ctx, line, PANEL_X0 + 16, ly, { size: 11, color: PALETTE.textSecondary });
      ly += 16;
    }
    return;
  }

  if (app.selectedTowerId != null && sim.towers.has(app.selectedTowerId)) {
    const t = sim.towers.get(app.selectedTowerId)!;
    const color = TOWER_COLOR[t.type];
    const branchLabel = t.branch ? ` — ${BRANCH_NAME[t.type][t.branch]}` : "";
    drawText(ctx, `${TOWER_NAME[t.type].toUpperCase()} — TIER ${t.tier}${branchLabel}`, PANEL_X0 + 16, top + 20, { size: 12, weight: 700, color });
    let ly = top + 40;
    for (const line of towerInfoLines(t.type, t.tier, t.branch)) {
      drawText(ctx, line, PANEL_X0 + 16, ly, { size: 11, color: PALETTE.textSecondary });
      ly += 15;
    }
    ly += 4;

    const isDamage = TOWER_DAMAGE_TYPE[t.type] != null;
    if (isDamage) {
      drawButton(ctx, ui, "targetPriority", PANEL_X0 + 16, ly, 118, 26, `AIM: ${t.targetPriority.toUpperCase()}`, { fontSize: 10 });
      drawButton(ctx, ui, "inertPriority", PANEL_X0 + 140, ly, 118, 26, `INERT-1ST: ${t.inertPriority ? "ON" : "OFF"}`, {
        fontSize: 10,
        active: t.inertPriority,
      });
      ly += 34;
    }

    if (t.tier < 3) {
      const toTier = (t.tier + 1) as 2 | 3;
      const cost = upgradeCost(t.type, toTier);
      const afford = sim.energy >= cost;
      drawButton(ctx, ui, "upgrade", PANEL_X0 + 16, ly, 242, 30, `UPGRADE TO ${toTier === 2 ? "II" : "III"} — ${cost}`, {
        disabled: !afford,
        accent: PALETTE.energy,
      });
      ly += 36;
    } else if (t.tier === 3 && !t.branch) {
      drawText(ctx, "CHOOSE A BRANCH:", PANEL_X0 + 16, ly, { size: 11, color: PALETTE.textTertiary });
      ly += 14;
      const names = BRANCH_NAME[t.type];
      drawButton(ctx, ui, "branchA", PANEL_X0 + 16, ly, 117, 30, names.A, { accent: color, data: "A" });
      drawButton(ctx, ui, "branchB", PANEL_X0 + 141, ly, 117, 30, names.B, { accent: color, data: "B" });
      ly += 36;
    }

    const fullRefund = t.builtDuringOpeningOrBuildPhase && sim.round === t.builtOnRound && sim.roundState !== "active";
    const refund = fullRefund ? t.totalSpent : Math.floor(t.totalSpent * 0.7);
    drawButton(ctx, ui, "sell", PANEL_X0 + 16, ly, 242, 28, `SELL — REFUND ${refund}`, { accent: PALETTE.alert });
    return;
  }

  drawNextRoundPreview(ctx, app, sim, top, bottom);
}

function drawWrapped(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  ctx.font = "12px monospace";
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      drawText(ctx, line, x, cy, { size: 12, color: PALETTE.textSecondary });
      line = w;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) drawText(ctx, line, x, cy, { size: 12, color: PALETTE.textSecondary });
}

const PREVIEW_KIND_NOTE: Record<string, string> = {
  Atom: "any damage",
  Dimer: "chip bonds (kinetic best), then strip",
  Polymer: "chip a big bond pool → a spray",
  Noble: "detect, then any damage",
  Isotope: "kinetic or nuclear; decays",
  Chelate: "detect, then chip bonds",
  Shroud: "detect AND kinetic/nuclear",
  Macromass: "kinetic/nuclear line + cleanup",
};

function drawNextRoundPreview(ctx: CanvasRenderingContext2D, _app: App, sim: Simulation, top: number, bottom: number) {
  const upcoming = sim.round + (sim.roundState === "opening" ? 1 : sim.roundState === "active" ? 0 : 1);
  const label = sim.roundState === "active" ? `ROUND ${Math.max(1, sim.round)} IN PROGRESS` : `NEXT: ROUND ${Math.min(TOTAL_ROUNDS, upcoming)}`;
  drawText(ctx, label, PANEL_X0 + 16, top + 20, { size: 12, weight: 700, color: PALETTE.textPrimary });

  const kinds = new Set<string>();
  const data = sim.currentRoundData;
  const seedRound = sim.roundState === "active" ? sim.round : Math.min(TOTAL_ROUNDS, sim.round + 1);
  const source =
    sim.roundState === "active" && data
      ? data.entries.map((e) => e.spec)
      : previewSpecsForRound(seedRound);
  for (const spec of source) {
    kinds.add(displayNameFor(spec));
  }

  let ly = top + 42;
  const iconFor: Record<string, keyof typeof Sprites.icons.matter> = {
    Atom: "atom",
    Dimer: "dimer",
    Polymer: "polymer",
    Noble: "noble",
    Isotope: "isotope",
    Chelate: "chelate",
    Shroud: "shroud",
    Macromass: "boss",
  };
  for (const kind of Array.from(kinds).slice(0, 8)) {
    const icon = Sprites.icons.matter[iconFor[kind] ?? "atom"];
    ctx.drawImage(icon, PANEL_X0 + 16, ly - 12, 16, 16);
    drawText(ctx, kind, PANEL_X0 + 38, ly, { size: 12, color: PALETTE.textPrimary, weight: 600 });
    drawText(ctx, PREVIEW_KIND_NOTE[kind] ?? "", PANEL_X0 + 38, ly + 13, { size: 10, color: PALETTE.textTertiary });
    ly += 32;
    if (ly > bottom - 10) break;
  }
}

function displayNameFor(spec: { kind: string; traits: { bonded: boolean; heavy: boolean; inert: boolean }; bondAtoms?: number }): string {
  if (spec.kind === "boss") return "Macromass";
  if (spec.traits.bonded) {
    if (spec.traits.inert) return "Chelate";
    return (spec.bondAtoms ?? 2) >= 4 ? "Polymer" : "Dimer";
  }
  if (spec.traits.heavy) return spec.traits.inert ? "Shroud" : "Isotope";
  if (spec.traits.inert) return "Noble";
  return "Atom";
}

import { generateRound } from "../game/waves";
function previewSpecsForRound(round: number) {
  return generateRound(round, 2).entries.map((e) => e.spec);
}

function drawRoundControl(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App, sim: Simulation, top: number) {
  const canStart = sim.roundState === "opening" || sim.roundState === "build";
  let label = "START ROUND";
  if (sim.roundState === "opening") label = "START ROUND 1";
  else if (sim.roundState === "build") label = `SEND EARLY (${Math.ceil(sim.buildPhaseRemainingMs / 1000)}s)`;
  else if (sim.roundState === "active") label = "ROUND IN PROGRESS";
  drawButton(ctx, ui, "startRound", PANEL_X0 + 10, top, 260, 38, label, { disabled: !canStart, accent: PALETTE.integrity });
  drawButton(ctx, ui, "speedPanel", PANEL_X0 + 10, top + 44, 260, 30, `SPEED: ${app.speedMultiplier}x  (F)`, {});
}

export function drawBuildPanel(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App) {
  drawPanel(ctx, PANEL_X0, PANEL_Y0, PANEL_X1 - PANEL_X0, PANEL_Y1 - PANEL_Y0, PALETTE.panel);
  ctx.strokeStyle = "#000";
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.moveTo(PANEL_X0 + 0.5, PANEL_Y0);
  ctx.lineTo(PANEL_X0 + 0.5, PANEL_Y1);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const sim = app.sim;
  if (!sim) return;

  const shopHover = drawShop(ctx, ui, app, sim);
  app.hoveredShop = shopHover;

  const inspectorTop = 366;
  const roundControlTop = PANEL_Y1 - 92;
  drawInspector(ctx, ui, app, sim, inspectorTop, roundControlTop - 8);
  drawRoundControl(ctx, ui, app, sim, roundControlTop);

  void BUILD_PHASE_S;
  void DAMAGE_COLOR;
}
