import { chromium } from "playwright";
import { mkdirSync, renameSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";

const url = process.argv[2] || "http://localhost:4173/";
const ROOT = "/work";
const PROOF = join(ROOT, "proof");
mkdirSync(PROOF, { recursive: true });

async function clickLogical(page, lx, ly) {
  const rect = await page.evaluate(() => {
    const c = document.getElementById("stage");
    const r = c.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  });
  await page.mouse.click(rect.left + (lx / 1280) * rect.width, rect.top + (ly / 720) * rect.height);
}

function findSpotExpr() {
  return `function findSpot(sim, sx, sy, maxR) {
    for (let r = 0; r < (maxR || 500); r += 16) {
      for (const [dx, dy] of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]]) {
        const x = sx + dx, y = sy + dy;
        if (x > 14 && x < 986 && y > 70 && y < 706 && sim.isPlacementLegal(x, y)) return { x, y };
      }
    }
    return null;
  }`;
}

const browser = await chromium.launch({ args: ["--no-sandbox"] });

// ============================================================ screenshots
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);

  // ---- title.png ----
  await page.screenshot({ path: join(PROOF, "title.png") });
  console.log("captured title.png");

  // ---- gameplay.png ----
  await clickLogical(page, 700, 392); // CONTAINMENT
  await page.waitForTimeout(200);
  await clickLogical(page, 270, 350); // Easy map (curved single path)
  await page.waitForTimeout(300);

  await page.evaluate(
    (helper) => {
      eval(helper);
      const { app } = window.__valence;
      const sim = app.sim;
      sim.energy = 5000;
      sim.startRound();

      const path0 = 0;
      // A Polymer (bonded) partway down the path
      const poly = sim.debugSpawn(
        { kind: "cluster", traits: { bonded: true, heavy: false, inert: false }, electrons: 3, bondAtoms: 4, bondPool: 10, speed: 40 },
        path0,
        120
      );
      // A Shroud (inert+heavy) further along
      const shroud = sim.debugSpawn(
        { kind: "isotope", traits: { bonded: false, heavy: true, inert: true }, electrons: 5, decaySteps: 2, speed: 40 },
        path0,
        260
      );
      // A couple of plain atoms
      sim.debugSpawn({ kind: "atom", traits: { bonded: false, heavy: false, inert: false }, electrons: 4, speed: 70 }, path0, 40);
      sim.debugSpawn({ kind: "atom", traits: { bonded: false, heavy: false, inert: false }, electrons: 3, speed: 80 }, path0, 380);

      const pPoly = sim.unitPos(poly);
      const pShroud = sim.unitPos(shroud);
      const s1 = findSpot(sim, pPoly.x, pPoly.y - 50, 300);
      const s2 = findSpot(sim, pShroud.x + 40, pShroud.y + 50, 300);
      const s3 = findSpot(sim, 550, 550, 300);
      const s4 = findSpot(sim, 850, 420, 300);
      if (s1) sim.buildTower("cleaver", s1.x, s1.y);
      if (s2) sim.buildTower("reactor", s2.x, s2.y);
      if (s3) sim.buildTower("catalyst", s3.x, s3.y);
      if (s4) sim.buildTower("beam", s4.x, s4.y);
      sim.selectedTowerId = null;
    },
    findSpotExpr()
  );

  // let it run in real time so towers aim/fire and particles show
  await page.waitForTimeout(1800);
  await page.screenshot({ path: join(PROOF, "gameplay.png") });
  console.log("captured gameplay.png");

  // ---- game-over.png ----
  await page.evaluate(() => {
    const { app } = window.__valence;
    const sim = app.sim;
    sim.integrity = 0;
    sim.outcome = "defeat";
    sim.roundState = "done";
    sim.round = 7;
    sim.score = 1240;
  });
  await page.waitForTimeout(150);
  // drive one frame via the normal loop by waiting; main.ts checks sim.outcome each frame
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(PROOF, "game-over.png") });
  console.log("captured game-over.png");

  await ctx.close();
}

// ============================================================ systems.webm
{
  const videoDir = "/tmp/proof-video-systems";
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await clickLogical(page, 700, 392);
  await page.waitForTimeout(200);
  await clickLogical(page, 270, 350);
  await page.waitForTimeout(300);

  // Phase A — bonded: a Polymer chipped open by a Cleaver into a spray, an Ionizer strips the freed atoms.
  await page.evaluate(
    (helper) => {
      eval(helper);
      const { app } = window.__valence;
      const sim = app.sim;
      sim.energy = 5000;
      sim.startRound();
      const path0 = 0;
      const poly = sim.debugSpawn(
        { kind: "cluster", traits: { bonded: true, heavy: false, inert: false }, electrons: 3, bondAtoms: 4, bondPool: 10, speed: 16 },
        path0,
        30
      );
      const p = sim.unitPos(poly);
      const cSpot = findSpot(sim, p.x + 5, p.y + 45, 300);
      if (cSpot) sim.buildTower("cleaver", cSpot.x, cSpot.y);
      const iSpot = findSpot(sim, p.x + 60, p.y + 45, 300);
      if (iSpot) sim.buildTower("ionizer", iSpot.x, iSpot.y);
    },
    findSpotExpr()
  );
  await page.waitForTimeout(4000);

  // Phase B — heavy: an Isotope shrugs off energy, then kinetic/nuclear crack it and it decays into alpha/beta.
  await page.evaluate(
    (helper) => {
      eval(helper);
      const { app } = window.__valence;
      const sim = app.sim;
      const path0 = 0;
      const iso = sim.debugSpawn(
        { kind: "isotope", traits: { bonded: false, heavy: true, inert: false }, electrons: 7, decaySteps: 2, speed: 0 },
        path0,
        620
      );
      const pi = sim.unitPos(iso);
      const eSpot = findSpot(sim, pi.x - 45, pi.y - 10, 300);
      if (eSpot) sim.buildTower("emitter", eSpot.x, eSpot.y); // fires on it and does nothing — energy is immune
      const ionSpot = findSpot(sim, pi.x, pi.y + 55, 300);
      if (ionSpot) sim.buildTower("ionizer", ionSpot.x, ionSpot.y); // mops up the alpha/beta spray
      window.__heavyReactorTimer = setTimeout(() => {
        const rSpot = findSpot(sim, pi.x + 45, pi.y - 10, 300);
        if (rSpot) sim.buildTower("reactor", rSpot.x, rSpot.y); // nuclear cracks it
      }, 1200);
    },
    findSpotExpr()
  );
  await page.waitForTimeout(5200);

  // Phase C — inert: a Catalyst reveals a Noble, then a Beam finishes it.
  await page.evaluate(
    (helper) => {
      eval(helper);
      const { app } = window.__valence;
      const sim = app.sim;
      const path0 = 0;
      // Detect-then-damage: the Catalyst reveals it first; only then can a non-detecting
      // Ionizer touch it (an Ionizer alone cannot see inert matter at all).
      const noble = sim.debugSpawn({ kind: "atom", traits: { bonded: false, heavy: false, inert: true }, electrons: 3, speed: 0 }, path0, 850);
      const pn = sim.unitPos(noble);
      const catSpot = findSpot(sim, pn.x - 55, pn.y, 300);
      if (catSpot) sim.buildTower("catalyst", catSpot.x, catSpot.y);
      window.__ionizerTimer = setTimeout(() => {
        const ionSpot2 = findSpot(sim, pn.x + 55, pn.y, 300);
        if (ionSpot2) sim.buildTower("ionizer", ionSpot2.x, ionSpot2.y);
      }, 1400);
    },
    findSpotExpr()
  );
  await page.waitForTimeout(4800);
  await ctx.close();
  const video = page.video();
  const savedPath = video ? await video.path() : null;
  if (savedPath && existsSync(savedPath)) {
    mkdirSync(dirname(join(PROOF, "systems.webm")), { recursive: true });
    renameSync(savedPath, join(PROOF, "systems.webm"));
    console.log("captured systems.webm");
  } else {
    console.log("WARNING: systems.webm not found at", savedPath);
  }
}

// ============================================================ pressure.webm
{
  const videoDir = "/tmp/proof-video-pressure";
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await clickLogical(page, 700, 392);
  await page.waitForTimeout(200);
  await clickLogical(page, 270, 350);
  await page.waitForTimeout(300);

  await page.evaluate(() => {
    const { app } = window.__valence;
    const sim = app.sim;
    sim.energy = 260; // light board — pressure should tell
    sim.integrity = 26; // near the alert threshold so it shows quickly
    sim.round = 9;
    sim.startRound(); // -> round 10, milestone boss
    app.speedMultiplier = 2;
  });
  await page.waitForTimeout(1500);
  // unmute path already handled by mute default false; ensure audio unlocked via a synthetic gesture
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.up();

  await page.waitForTimeout(10000);
  await ctx.close();
  const video = page.video();
  const savedPath = video ? await video.path() : null;
  if (savedPath && existsSync(savedPath)) {
    renameSync(savedPath, join(PROOF, "pressure.webm"));
    console.log("captured pressure.webm");
  } else {
    console.log("WARNING: pressure.webm not found at", savedPath);
  }
}

await browser.close();
console.log("all proof captured");
