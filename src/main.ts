import { setupStage, clearStage, toStageCoords } from "./render/stage";
import { App } from "./game/app";
import { FxManager } from "./render/fx";
import { audio } from "./audio/audio";
import { UiFrame } from "./render/ui";
import { drawStatusBar, drawBuildPanel } from "./render/draw-hud";
import { drawTitle, drawMapSelect, drawHowTo, drawPauseMenu, drawEndScreen } from "./render/draw-menus";
import { drawBoardBackground, drawMap, drawPlacementCue } from "./render/draw-board";
import { drawTower, drawProjectile } from "./render/draw-towers";
import { drawUnit } from "./render/draw-matter";
import { getTowerStats, TOWER_BASE_COST } from "./game/towers";
import { TARGET_PRIORITIES, type TowerId } from "./game/types";
import { BOARD_X0, BOARD_X1, BOARD_Y0, BOARD_Y1, TICK_MS, TOWER_FOOTPRINT_R } from "./game/constants";
import { PALETTE } from "./render/palette";

const canvas = document.getElementById("stage") as HTMLCanvasElement;
const stage = setupStage(canvas);
const app = new App();
const fx = new FxManager();
let lastUi = new UiFrame();
let lastReal = performance.now();
let accumulatorMs = 0;

function shopTowerAt(index: number): TowerId | null {
  const order: TowerId[] = ["emitter", "ionizer", "cleaver", "reactor", "beam", "catalyst", "moderator"];
  return order[index] ?? null;
}

// ---------------------------------------------------------------- input

function unlockAudioOnce() {
  audio.unlock();
  window.removeEventListener("pointerdown", unlockAudioOnce);
  window.removeEventListener("keydown", unlockAudioOnce);
}
window.addEventListener("pointerdown", unlockAudioOnce);
window.addEventListener("keydown", unlockAudioOnce);
audio.init();

canvas.addEventListener("mousemove", (e) => {
  app.pointer = toStageCoords(canvas, e.clientX, e.clientY);
});
canvas.addEventListener("mouseleave", () => {
  app.pointer = { x: -1, y: -1 };
});

canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (app.heldTowerType) {
    app.heldTowerType = null;
  }
});

canvas.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;
  const p = toStageCoords(canvas, e.clientX, e.clientY);
  handleClick(p.x, p.y);
});

function handleClick(x: number, y: number) {
  const hit = lastUi.hitTest(x, y);
  if (hit) {
    handleUiAction(hit.id, hit.data);
    return;
  }
  if (app.screen !== "play" || !app.sim) return;
  if (x < BOARD_X0 || x > BOARD_X1 || y < BOARD_Y0 || y > BOARD_Y1) return;

  const sim = app.sim;
  if (app.heldTowerType) {
    const built = sim.buildTower(app.heldTowerType, x, y);
    if (built) app.selectedTowerId = built.id;
    return;
  }

  let clicked: number | null = null;
  for (const t of sim.towers.values()) {
    if (Math.hypot(t.x - x, t.y - y) <= TOWER_FOOTPRINT_R + 4) {
      clicked = t.id;
      break;
    }
  }
  app.selectedTowerId = clicked;
}

function handleUiAction(id: string, data: any) {
  const sim = app.sim;
  switch (id) {
    case "titleMenu":
      if (data === 0) {
        app.screen = "mapSelect";
      } else {
        app.screen = "howTo";
      }
      return;
    case "mapCard":
      app.mapSelectIndex = data;
      app.startCampaign(app.maps[data].id);
      return;
    case "mapBack":
      app.screen = "title";
      return;
    case "howToBack":
      app.screen = "title";
      return;
    case "pauseMenuItem":
      if (data === 0) {
        app.inPlacePaused = false;
        app.screen = "play";
      } else if (data === 1) {
        app.restartCampaign();
      } else {
        app.goToMenu();
      }
      return;
    case "endMenuItem":
      if (data === 0) app.restartCampaign();
      else app.goToMenu();
      return;
    case "speed":
    case "speedPanel":
      app.speedMultiplier = (((app.speedMultiplier % 3) + 1) as 1 | 2 | 3);
      return;
    case "pause":
      if (app.screen === "play") app.inPlacePaused = !app.inPlacePaused;
      return;
    case "mute":
      app.muted = !app.muted;
      audio.setMuted(app.muted);
      return;
    case "shop": {
      const type: TowerId = data;
      if (!sim) return;
      if (sim.energy < TOWER_BASE_COST[type]) return;
      app.heldTowerType = type;
      app.selectedTowerId = null;
      return;
    }
    case "upgrade":
      if (sim && app.selectedTowerId != null) sim.upgradeTower(app.selectedTowerId);
      return;
    case "branchA":
    case "branchB":
      if (sim && app.selectedTowerId != null) sim.chooseBranch(app.selectedTowerId, data);
      return;
    case "sell":
      if (sim && app.selectedTowerId != null) {
        sim.sellTower(app.selectedTowerId);
        app.selectedTowerId = null;
      }
      return;
    case "targetPriority":
      if (sim && app.selectedTowerId != null) sim.cycleTargetPriority(app.selectedTowerId);
      return;
    case "inertPriority":
      if (sim && app.selectedTowerId != null) sim.toggleInertPriority(app.selectedTowerId);
      return;
    case "startRound":
      sim?.startRound();
      return;
  }
}

window.addEventListener("keydown", (e) => {
  const sim = app.sim;
  if (e.code === "Escape") {
    if (app.screen === "play") {
      if (app.heldTowerType) {
        app.heldTowerType = null;
      } else if (app.selectedTowerId != null) {
        app.selectedTowerId = null;
      } else {
        app.screen = "pauseMenu";
      }
    } else if (app.screen === "pauseMenu") {
      app.inPlacePaused = false;
      app.screen = "play";
    } else if (app.screen === "mapSelect" || app.screen === "howTo") {
      app.screen = "title";
    }
    e.preventDefault();
    return;
  }

  if (app.screen === "play" && sim) {
    if (e.code >= "Digit1" && e.code <= "Digit7") {
      const idx = Number(e.code.slice(5)) - 1;
      const type = shopTowerAt(idx);
      if (type && sim.energy >= TOWER_BASE_COST[type]) {
        app.heldTowerType = type;
        app.selectedTowerId = null;
      }
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      if (sim.roundState === "opening" || sim.roundState === "build") sim.startRound();
      else if (sim.roundState === "active") app.inPlacePaused = !app.inPlacePaused;
      return;
    }
    if (e.code === "KeyU" && app.selectedTowerId != null) {
      sim.upgradeTower(app.selectedTowerId);
      return;
    }
    if (e.code === "KeyS" && app.selectedTowerId != null) {
      sim.sellTower(app.selectedTowerId);
      app.selectedTowerId = null;
      return;
    }
    if (e.code === "KeyT" && app.selectedTowerId != null) {
      sim.cycleTargetPriority(app.selectedTowerId);
      return;
    }
    if (e.code === "KeyI" && app.selectedTowerId != null) {
      sim.toggleInertPriority(app.selectedTowerId);
      return;
    }
    if (e.code === "KeyF") {
      app.speedMultiplier = (((app.speedMultiplier % 3) + 1) as 1 | 2 | 3);
      return;
    }
  }

  if (e.code === "KeyM") {
    app.muted = !app.muted;
    audio.setMuted(app.muted);
    return;
  }

  if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "ArrowLeft" || e.code === "ArrowDown" || e.code === "KeyS" || e.code === "ArrowRight") {
    const dir = e.code === "ArrowUp" || e.code === "KeyW" || e.code === "ArrowLeft" ? -1 : 1;
    if (app.screen === "title") app.menuIndex = (app.menuIndex + dir + 2) % 2;
    else if (app.screen === "mapSelect") app.mapSelectIndex = (app.mapSelectIndex + dir + app.maps.length) % app.maps.length;
    else if (app.screen === "pauseMenu") app.pauseMenuIndex = (app.pauseMenuIndex + dir + 3) % 3;
    else if (app.screen === "victory" || app.screen === "defeat") app.endMenuIndex = (app.endMenuIndex + dir + 2) % 2;
    return;
  }

  if (e.code === "Enter" || (e.code === "Space" && app.screen !== "play")) {
    e.preventDefault();
    if (app.screen === "title") handleUiAction("titleMenu", app.menuIndex);
    else if (app.screen === "mapSelect") handleUiAction("mapCard", app.mapSelectIndex);
    else if (app.screen === "howTo") app.screen = "title";
    else if (app.screen === "pauseMenu") handleUiAction("pauseMenuItem", app.pauseMenuIndex);
    else if (app.screen === "victory" || app.screen === "defeat") handleUiAction("endMenuItem", app.endMenuIndex);
    return;
  }
});

// ---------------------------------------------------------------- render

function drawHeldGhost(ctx: CanvasRenderingContext2D) {
  if (!app.heldTowerType || !app.sim) return;
  const { x, y } = app.pointer;
  if (x < BOARD_X0 || x > BOARD_X1 || y < BOARD_Y0 || y > BOARD_Y1) return;
  const legal = app.sim.isPlacementLegal(x, y);
  const stats = getTowerStats(app.heldTowerType, 1, null);
  drawPlacementCue(ctx, x, y, legal, stats.range);
}

function drawPlayScreen(ctx: CanvasRenderingContext2D, ui: UiFrame, nowMs: number) {
  const sim = app.sim!;
  drawBoardBackground(ctx);
  drawMap(ctx, sim.map);

  for (const z of sim.falloutZones) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(199,225,74,0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(199,225,74,0.4)";
    ctx.stroke();
    ctx.restore();
  }

  for (const t of sim.towers.values()) {
    drawTower(ctx, t, nowMs, t.id === app.selectedTowerId);
  }
  for (const u of sim.units.values()) {
    const p = sim.unitPos(u);
    drawUnit(ctx, u, p.x, p.y, nowMs);
  }
  for (const proj of sim.projectiles) {
    drawProjectile(ctx, proj);
  }

  fx.draw(ctx);
  drawHeldGhost(ctx);

  drawStatusBar(ctx, ui, app);
  drawBuildPanel(ctx, ui, app);

  if (app.inPlacePaused) {
    ctx.save();
    ctx.fillStyle = "rgba(9,13,19,0.28)";
    ctx.fillRect(BOARD_X0, BOARD_Y0, BOARD_X1 - BOARD_X0, BOARD_Y1 - BOARD_Y0);
    ctx.font = "bold 34px monospace";
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", (BOARD_X0 + BOARD_X1) / 2, (BOARD_Y0 + BOARD_Y1) / 2);
    ctx.restore();
  }
}

function render(nowMs: number) {
  clearStage(stage.ctx);
  const ui = new UiFrame();
  ui.begin(app.pointer.x, app.pointer.y);

  switch (app.screen) {
    case "title":
      drawTitle(stage.ctx, ui, app, nowMs);
      break;
    case "mapSelect":
      drawMapSelect(stage.ctx, ui, app, nowMs);
      break;
    case "howTo":
      drawHowTo(stage.ctx, ui, nowMs);
      break;
    case "play":
      drawPlayScreen(stage.ctx, ui, nowMs);
      break;
    case "pauseMenu":
      if (app.sim) drawPlayScreen(stage.ctx, ui, nowMs);
      drawPauseMenu(stage.ctx, ui, app);
      break;
    case "victory":
      drawEndScreen(stage.ctx, ui, app, "victory");
      break;
    case "defeat":
      drawEndScreen(stage.ctx, ui, app, "defeat");
      break;
  }

  lastUi = ui;
}

// ---------------------------------------------------------------- loop

function frame(nowReal: number) {
  const dtReal = Math.min(0.25, (nowReal - lastReal) / 1000);
  lastReal = nowReal;

  let visualNowMs = performance.now();

  if (app.screen === "play" && app.sim && !app.inPlacePaused) {
    const sim = app.sim;
    accumulatorMs += dtReal * 1000 * app.speedMultiplier;
    let steps = 0;
    while (accumulatorMs >= TICK_MS && steps < 12) {
      sim.tick();
      accumulatorMs -= TICK_MS;
      steps++;
    }
    if (sim.fxQueue.length) {
      for (const e of sim.fxQueue) fx.spawn(e.system, e.x, e.y, e.scale);
      sim.fxQueue.length = 0;
    }
    if (sim.sfxQueue.length) {
      for (const e of sim.sfxQueue) audio.play(e.name);
      sim.sfxQueue.length = 0;
    }
    if (sim.outcome === "victory") app.screen = "victory";
    else if (sim.outcome === "defeat") app.screen = "defeat";
    visualNowMs = sim.clockMs;
  } else if (app.screen === "play" && app.sim && app.inPlacePaused) {
    visualNowMs = app.sim.clockMs;
  }

  fx.update(dtReal);
  render(visualNowMs);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

void TARGET_PRIORITIES;

// Exposed for automated verification only — normal play never touches this.
(window as any).__valence = { app };
