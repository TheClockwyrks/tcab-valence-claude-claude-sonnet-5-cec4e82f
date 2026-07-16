import type { App } from "../game/app";
import { PALETTE, monoFont } from "./palette";
import { drawButton, drawPanel, drawText, UiFrame } from "./ui";
import { STAGE_H, STAGE_W } from "../game/constants";
import type { MapDef } from "../game/types";

function backdrop(ctx: CanvasRenderingContext2D, nowMs: number) {
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = PALETTE.pathGlow;
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const y = 80 + i * 130 + Math.sin(nowMs / 2000 + i) * 10;
    ctx.beginPath();
    ctx.moveTo(-40, y);
    for (let x = 0; x <= STAGE_W + 40; x += 40) {
      ctx.lineTo(x, y + Math.sin(x / 140 + nowMs / 1600 + i) * 24);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "rgba(9,13,19,0.55)";
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
}

export function drawTitle(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App, nowMs: number) {
  backdrop(ctx, nowMs);
  drawText(ctx, "VALENCE", STAGE_W / 2, 240, { size: 72, weight: 700, align: "center", color: PALETTE.textPrimary });
  drawText(ctx, "break the matter down before it reaches the collector", STAGE_W / 2, 284, {
    size: 15,
    align: "center",
    color: PALETTE.textSecondary,
  });

  const items = ["CONTAINMENT", "HOW TO PLAY"];
  const startY = 370;
  items.forEach((label, i) => {
    const y = startY + i * 58;
    const selected = app.menuIndex === i;
    const hovered = drawButton(ctx, ui, "titleMenu", STAGE_W / 2 - 160, y, 320, 44, label, {
      active: selected,
      accent: PALETTE.integrity,
      fontSize: 16,
      data: i,
    });
    if (hovered) app.menuIndex = i;
  });

  drawText(ctx, "MOUSE OR ARROW KEYS + ENTER", STAGE_W / 2, STAGE_H - 30, { size: 11, align: "center", color: PALETTE.textTertiary });
}

function miniMapPreview(ctx: CanvasRenderingContext2D, map: MapDef, x: number, y: number, w: number, h: number) {
  drawPanel(ctx, x, y, w, h, "#0b1119");
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of map.paths) {
    for (const pt of p.points) {
      minX = Math.min(minX, pt.x);
      minY = Math.min(minY, pt.y);
      maxX = Math.max(maxX, pt.x);
      maxY = Math.max(maxY, pt.y);
    }
  }
  const sx = (w - 16) / Math.max(1, maxX - minX);
  const sy = (h - 16) / Math.max(1, maxY - minY);
  const s = Math.min(sx, sy);
  const ox = x + 8 - minX * s;
  const oy = y + 8 - minY * s;
  ctx.strokeStyle = PALETTE.pathGlow;
  ctx.lineWidth = 2.5;
  for (const p of map.paths) {
    ctx.beginPath();
    p.points.forEach((pt, i) => {
      const px = ox + pt.x * s;
      const py = oy + pt.y * s;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMapSelect(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App, nowMs: number) {
  backdrop(ctx, nowMs);
  drawText(ctx, "MAP SELECT", STAGE_W / 2, 90, { size: 32, weight: 700, align: "center" });
  drawText(ctx, "choose the map to defend — same campaign, same towers, different topology", STAGE_W / 2, 118, {
    size: 13,
    align: "center",
    color: PALETTE.textSecondary,
  });

  const maps = app.maps;
  const cardW = 340;
  const cardH = 380;
  const gap = 30;
  const totalW = maps.length * cardW + (maps.length - 1) * gap;
  const startX = STAGE_W / 2 - totalW / 2;
  const y = 160;

  maps.forEach((map, i) => {
    const x = startX + i * (cardW + gap);
    const selected = app.mapSelectIndex === i;
    const hovered = ui.add({ id: "mapCard", x, y, w: cardW, h: cardH, data: i });
    drawPanel(ctx, x, y, cardW, cardH, hovered || selected ? "#182230" : PALETTE.panel);
    ctx.strokeStyle = selected ? PALETTE.integrity : PALETTE.textTertiary;
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeRect(x + 1, y + 1, cardW - 2, cardH - 2);
    if (hovered) app.mapSelectIndex = i;

    miniMapPreview(ctx, map, x + 16, y + 16, cardW - 32, 190);
    drawText(ctx, map.name, x + cardW / 2, y + 232, { size: 16, weight: 700, align: "center" });
    drawText(ctx, map.difficulty.toUpperCase(), x + cardW / 2, y + 254, {
      size: 12,
      align: "center",
      color: map.difficulty === "Easy" ? PALETTE.atomI : map.difficulty === "Medium" ? PALETTE.energy : PALETTE.alert,
      weight: 700,
    });
    drawText(ctx, `${map.topology.toUpperCase()} · ${map.pathStyle.toUpperCase()}`, x + cardW / 2, y + 274, {
      size: 11,
      align: "center",
      color: PALETTE.textSecondary,
    });
    wrapCentered(ctx, map.description, x + cardW / 2, y + 298, cardW - 32);
  });

  drawButton(ctx, ui, "mapBack", STAGE_W / 2 - 80, y + cardH + 30, 160, 40, "BACK", { fontSize: 13 });
}

function wrapCentered(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, maxWidth: number) {
  ctx.font = monoFont(11);
  const words = text.split(" ");
  let line = "";
  const lines: string[] = [];
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => drawText(ctx, l, cx, y + i * 15, { size: 11, align: "center", color: PALETTE.textTertiary }));
}

const HOW_TO_TEXT: string[] = [
  "GOAL",
  "Unstable matter streams from an inlet toward a collector. Place towers beside",
  "the paths to break it down before it leaks — every leak costs integrity, every",
  "neutralize pays energy.",
  "",
  "DAMAGE & TRAITS",
  "Every unit has electron-shell hit points and up to three stacking traits:",
  "  BONDED — an outer bond pool any tower chips through (kinetic x2, fastest).",
  "  HEAVY — a radioactive isotope; only kinetic or nuclear hurts it. It decays,",
  "          shedding alpha/beta particles as it's worn down.",
  "  INERT — untargetable until a detector reveals it (Catalyst, Reactor Fallout,",
  "          Array Ionizer, or a Beam, which sees it natively).",
  "Late rounds stack traits (a Shroud is inert+heavy, a Chelate is inert+bonded).",
  "",
  "ECONOMY",
  "Energy comes from neutralize bounties, round-clear bonuses, interest, and",
  "sending a round early. Integrity never regenerates — hit zero and containment",
  "fails. Clear round 20 with integrity left to win.",
  "",
  "CONTROLS",
  "Click a shop entry (or press 1-7) to hold a tower, click a legal spot to build.",
  "Click a built tower to select it: U upgrades, S sells, T cycles targeting,",
  "I toggles inert-priority. SPACE starts a round / toggles in-place pause.",
  "F cycles game speed. M mutes. ESC opens the pause menu.",
];

export function drawHowTo(ctx: CanvasRenderingContext2D, ui: UiFrame, nowMs: number) {
  backdrop(ctx, nowMs);
  drawText(ctx, "HOW TO PLAY", STAGE_W / 2, 60, { size: 28, weight: 700, align: "center" });
  let y = 106;
  for (const line of HOW_TO_TEXT) {
    const heading = line === line.toUpperCase() && line.trim().length > 0 && !line.startsWith(" ");
    drawText(ctx, line, 180, y, { size: 13, color: heading ? PALETTE.integrity : PALETTE.textSecondary, weight: heading ? 700 : 400 });
    y += 22;
  }
  drawButton(ctx, ui, "howToBack", STAGE_W / 2 - 80, STAGE_H - 64, 160, 40, "BACK", { fontSize: 13 });
}

export function drawPauseMenu(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App) {
  ctx.fillStyle = "rgba(9,13,19,0.72)";
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const w = 360;
  const h = 300;
  const x = STAGE_W / 2 - w / 2;
  const y = STAGE_H / 2 - h / 2;
  drawPanel(ctx, x, y, w, h, PALETTE.panel);
  ctx.strokeStyle = PALETTE.textTertiary;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  drawText(ctx, "PAUSED", STAGE_W / 2, y + 50, { size: 24, weight: 700, align: "center" });

  const items = ["RESUME", "RESTART", "QUIT TO MENU"];
  items.forEach((label, i) => {
    const iy = y + 90 + i * 58;
    const selected = app.pauseMenuIndex === i;
    const hovered = drawButton(ctx, ui, "pauseMenuItem", x + 30, iy, w - 60, 44, label, { active: selected, accent: PALETTE.integrity, data: i });
    if (hovered) app.pauseMenuIndex = i;
  });
}

export function drawEndScreen(ctx: CanvasRenderingContext2D, ui: UiFrame, app: App, kind: "victory" | "defeat") {
  const sim = app.sim;
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const title = kind === "victory" ? "CONTAINMENT HOLDS" : "CONTAINMENT FAILED";
  const color = kind === "victory" ? PALETTE.integrity : PALETTE.alert;
  drawText(ctx, title, STAGE_W / 2, 220, { size: 40, weight: 700, align: "center", color });

  const score = sim?.score ?? 0;
  const roundLine = kind === "victory" ? `ROUNDS SURVIVED: ${sim?.round ?? 20} / 20` : `ROUND REACHED: ${sim?.round ?? 0} / 20`;
  drawText(ctx, `SCORE: ${score}`, STAGE_W / 2, 280, { size: 20, align: "center", color: PALETTE.energy });
  drawText(ctx, roundLine, STAGE_W / 2, 310, { size: 15, align: "center", color: PALETTE.textSecondary });
  if (kind === "victory") {
    drawText(ctx, `INTEGRITY REMAINING: ${Math.floor(sim?.integrity ?? 0)}`, STAGE_W / 2, 336, { size: 15, align: "center", color: PALETTE.integrity });
  }

  const items = kind === "victory" ? ["PLAY AGAIN", "MENU"] : ["TRY AGAIN", "MENU"];
  items.forEach((label, i) => {
    const x = STAGE_W / 2 - 170 + i * 200;
    const y = 400;
    const selected = app.endMenuIndex === i;
    const hovered = drawButton(ctx, ui, "endMenuItem", x, y, 170, 46, label, { active: selected, accent: color, data: i });
    if (hovered) app.endMenuIndex = i;
  });
}
