import { join } from "node:path";
import { Sprite } from "./lib.mjs";
import { PALETTE, lighten, darken, alpha } from "./palette.mjs";

const ROOT = "/work/assets";
const P = PALETTE;

// ---- shared helpers ------------------------------------------------------

/** A pointed wedge (staircase of rects) from `xStart` growing toward `+x`, centered on `cy`. */
function wedge(s, xStart, cy, steps, stepW, maxH, color) {
  for (let i = 0; i < steps; i++) {
    const h = Math.max(1, Math.round(maxH * (1 - i / steps)));
    s.fillRect(xStart + i * stepW, Math.round(cy - h / 2), stepW, h, color);
  }
}

function ring(s, cx, cy, r, color) {
  s.strokeCircle(cx, cy, r, color);
}

function bolt(s, cx, cy, r, color) {
  s.fillCircle(cx, cy, r, color);
  s.fillCircle(cx - Math.round(r * 0.3), cy - Math.round(r * 0.3), Math.max(1, Math.round(r * 0.35)), lighten(color, 0.35));
}

// ---- board ----------------------------------------------------------------

function board() {
  // track tile: 32x20, glowing conduit pointing +x, tileable, rotated per-segment in code.
  {
    const s = new Sprite(join(ROOT, "board/track.png"), 32, 20);
    s.fillRect(0, 3, 32, 14, P.path);
    s.fillRect(0, 8, 32, 4, P.pathGlow);
    s.line(0, 3, 31, 3, darken(P.path, 0.15));
    s.line(0, 16, 31, 16, darken(P.path, 0.15));
    for (const cx of [6, 16, 26]) {
      s.line(cx - 3, 6, cx, 10, lighten(P.pathGlow, 0.35));
      s.line(cx, 10, cx - 3, 14, lighten(P.pathGlow, 0.35));
    }
  }
  // inlet: 40x40, glowing intake mouth.
  {
    const s = new Sprite(join(ROOT, "board/inlet.png"), 40, 40);
    s.fillCircle(20, 20, 17, P.panel);
    ring(s, 20, 20, 17, P.energy);
    s.fillCircle(20, 20, 12, P.substrate);
    s.fillCircle(20, 20, 7, P.pathGlow);
    s.fillCircle(20, 20, 3, lighten(P.pathGlow, 0.4));
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const x0 = Math.round(20 + Math.cos(ang) * 14);
      const y0 = Math.round(20 + Math.sin(ang) * 14);
      const x1 = Math.round(20 + Math.cos(ang) * 18);
      const y1 = Math.round(20 + Math.sin(ang) * 18);
      s.line(x0, y0, x1, y1, P.energy);
    }
  }
  // collector: 40x40, drain grate.
  {
    const s = new Sprite(join(ROOT, "board/collector.png"), 40, 40);
    s.fillCircle(20, 20, 17, P.panel);
    ring(s, 20, 20, 17, P.integrity);
    s.fillCircle(20, 20, 12, P.substrate);
    for (let i = -8; i <= 8; i += 4) {
      s.line(20 + i, 10, 20 + i, 30, darken(P.integrity, 0.2));
    }
    ring(s, 20, 20, 6, P.alert);
  }
}

// ---- towers -----------------------------------------------------------

function base(path, color, shape) {
  const s = new Sprite(path, 32, 32);
  if (shape === "hex") {
    s.fillRect(9, 4, 14, 24, P.panel);
    s.fillRect(4, 9, 24, 14, P.panel);
  } else if (shape === "rail") {
    s.fillRect(3, 12, 26, 8, P.panel);
  } else if (shape === "diamond") {
    wedge(s, 2, 16, 7, 2, 26, P.panel);
    s.mirrorHorizontal(16);
  } else {
    s.fillCircle(16, 16, 14, P.panel);
  }
  ring(s, 16, 16, 14, color);
  s.fillCircle(16, 16, 9, P.substrate);
  for (const [dx, dy] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) {
    s.fillCircle(16 + dx, 16 + dy, 1, darken(color, 0.1));
  }
  return s;
}

function towerIconGlyph(path, color, draw) {
  const s = new Sprite(path, 16, 16);
  draw(s);
  return s;
}

function towers() {
  // ===== Emitter — energy, round turret, single lens =====
  base(join(ROOT, "towers/emitter/base.png"), P.emitter, "round");
  {
    const s = new Sprite(join(ROOT, "towers/emitter/head_t1.png"), 32, 32);
    s.fillCircle(16, 16, 6, P.emitter);
    s.fillRect(16, 13, 9, 6, P.emitter);
    s.fillCircle(24, 16, 3, P.electron);
  }
  {
    const s = new Sprite(join(ROOT, "towers/emitter/head_t2.png"), 32, 32);
    s.fillCircle(16, 16, 7, P.emitter);
    s.fillRect(16, 13, 11, 6, P.emitter);
    s.fillCircle(26, 16, 3, P.electron);
    ring(s, 16, 16, 9, lighten(P.emitter, 0.2));
  }
  {
    const s = new Sprite(join(ROOT, "towers/emitter/head_t3a.png"), 32, 32); // CHARGED
    s.fillCircle(16, 16, 7, P.emitter);
    s.fillRect(16, 13, 11, 6, P.emitter);
    s.fillCircle(26, 16, 4, P.electron);
    ring(s, 16, 16, 10, P.energy);
    ring(s, 26, 16, 6, alpha(P.energy, 0.7));
  }
  {
    const s = new Sprite(join(ROOT, "towers/emitter/head_t3b.png"), 32, 32); // SPREAD
    s.fillCircle(16, 16, 7, P.emitter);
    for (const dy of [-7, 0, 7]) {
      s.fillRect(16, 16 + dy - 2, 10, 4, P.emitter);
      s.fillCircle(25, 16 + dy, 2, P.electron);
    }
    ring(s, 16, 16, 9, lighten(P.emitter, 0.2));
  }

  // ===== Ionizer — energy, twin rapid barrels =====
  base(join(ROOT, "towers/ionizer/base.png"), P.energyDmg, "round");
  {
    const s = new Sprite(join(ROOT, "towers/ionizer/head_t1.png"), 32, 32);
    s.fillCircle(16, 16, 6, P.energyDmg);
    s.fillRect(16, 11, 10, 3, P.energyDmg);
    s.fillRect(16, 18, 10, 3, P.energyDmg);
    s.fillCircle(25, 12, 1, P.electron);
    s.fillCircle(25, 20, 1, P.electron);
  }
  {
    const s = new Sprite(join(ROOT, "towers/ionizer/head_t2.png"), 32, 32);
    s.fillCircle(16, 16, 7, P.energyDmg);
    s.fillRect(16, 10, 12, 3, P.energyDmg);
    s.fillRect(16, 19, 12, 3, P.energyDmg);
    s.fillCircle(27, 11, 1, P.electron);
    s.fillCircle(27, 20, 1, P.electron);
    ring(s, 16, 16, 9, lighten(P.energyDmg, 0.2));
  }
  {
    const s = new Sprite(join(ROOT, "towers/ionizer/head_t3a.png"), 32, 32); // ARRAY
    s.fillCircle(16, 16, 7, P.energyDmg);
    s.fillRect(16, 10, 12, 3, P.energyDmg);
    s.fillRect(16, 19, 12, 3, P.energyDmg);
    s.fillCircle(16, 8, 3, P.catalyst);
    ring(s, 16, 8, 4, alpha(P.catalyst, 0.6));
  }
  {
    const s = new Sprite(join(ROOT, "towers/ionizer/head_t3b.png"), 32, 32); // OVERCHARGE
    s.fillCircle(16, 16, 7, P.energyDmg);
    s.fillRect(16, 10, 12, 3, P.energyDmg);
    s.fillRect(16, 19, 12, 3, P.energyDmg);
    s.line(18, 14, 22, 16, P.electron);
    s.line(22, 16, 19, 17, P.electron);
    s.line(19, 17, 24, 20, P.electron);
  }

  // ===== Cleaver — kinetic, wedge blade =====
  base(join(ROOT, "towers/cleaver/base.png"), P.kineticDmg, "hex");
  {
    const s = new Sprite(join(ROOT, "towers/cleaver/head_t1.png"), 32, 32);
    s.fillCircle(14, 16, 6, P.kineticDmg);
    wedge(s, 16, 16, 5, 2, 14, P.kineticDmg);
  }
  {
    const s = new Sprite(join(ROOT, "towers/cleaver/head_t2.png"), 32, 32);
    s.fillCircle(14, 16, 7, P.kineticDmg);
    wedge(s, 16, 16, 6, 2, 18, P.kineticDmg);
    ring(s, 14, 16, 9, lighten(P.kineticDmg, 0.2));
  }
  {
    const s = new Sprite(join(ROOT, "towers/cleaver/head_t3a.png"), 32, 32); // REND
    s.fillCircle(14, 16, 7, P.kineticDmg);
    wedge(s, 16, 16, 7, 2, 20, P.kineticDmg);
    s.line(28, 10, 28, 22, lighten(P.kineticDmg, 0.3));
  }
  {
    const s = new Sprite(join(ROOT, "towers/cleaver/head_t3b.png"), 32, 32); // IMPACTOR
    s.fillCircle(14, 16, 8, P.kineticDmg);
    wedge(s, 16, 16, 6, 3, 22, P.kineticDmg);
    ring(s, 22, 16, 10, alpha(P.alert, 0.6));
  }

  // ===== Reactor — nuclear, rotor core, AoE =====
  base(join(ROOT, "towers/reactor/base.png"), P.nuclearDmg, "round");
  {
    const s = new Sprite(join(ROOT, "towers/reactor/head_t1.png"), 32, 32);
    s.fillCircle(16, 16, 8, P.nuclearDmg);
    s.fillCircle(16, 16, 4, P.substrate);
    for (const [dx, dy] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) {
      s.fillRect(16 + dx - 1, 16 + dy - 1, 3, 3, lighten(P.nuclearDmg, 0.25));
    }
  }
  {
    const s = new Sprite(join(ROOT, "towers/reactor/head_t2.png"), 32, 32);
    s.fillCircle(16, 16, 9, P.nuclearDmg);
    s.fillCircle(16, 16, 4, P.substrate);
    for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]]) {
      s.fillRect(16 + dx - 1, 16 + dy - 1, 2, 2, lighten(P.nuclearDmg, 0.25));
    }
    ring(s, 16, 16, 11, lighten(P.nuclearDmg, 0.2));
  }
  {
    const s = new Sprite(join(ROOT, "towers/reactor/head_t3a.png"), 32, 32); // CHAIN
    s.fillCircle(16, 16, 10, P.nuclearDmg);
    s.fillCircle(16, 16, 4, P.substrate);
    ring(s, 16, 16, 13, P.alert);
    ring(s, 16, 16, 15, alpha(P.alert, 0.5));
  }
  {
    const s = new Sprite(join(ROOT, "towers/reactor/head_t3b.png"), 32, 32); // FALLOUT
    s.fillCircle(16, 16, 9, P.nuclearDmg);
    s.fillCircle(16, 16, 4, P.substrate);
    ring(s, 16, 16, 12, P.heavy);
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      s.fillCircle(Math.round(16 + Math.cos(ang) * 13), Math.round(16 + Math.sin(ang) * 13), 1, P.heavy);
    }
  }

  // ===== Beam — energy lance, long barrel =====
  base(join(ROOT, "towers/beam/base.png"), P.beam, "rail");
  {
    const s = new Sprite(join(ROOT, "towers/beam/head_t1.png"), 32, 32);
    s.fillCircle(12, 16, 6, P.beam);
    s.fillRect(12, 14, 16, 4, P.beam);
    s.fillCircle(27, 16, 2, P.electron);
  }
  {
    const s = new Sprite(join(ROOT, "towers/beam/head_t2.png"), 32, 32);
    s.fillCircle(12, 16, 7, P.beam);
    s.fillRect(12, 14, 18, 4, P.beam);
    s.fillCircle(29, 16, 2, P.electron);
    ring(s, 12, 16, 9, lighten(P.beam, 0.2));
  }
  {
    const s = new Sprite(join(ROOT, "towers/beam/head_t3a.png"), 32, 32); // LANCE
    s.fillCircle(12, 16, 7, P.beam);
    s.fillRect(12, 15, 20, 2, P.beam);
    s.fillRect(12, 13, 20, 1, lighten(P.beam, 0.3));
    s.fillRect(12, 18, 20, 1, lighten(P.beam, 0.3));
    s.fillCircle(31, 16, 1, P.electron);
  }
  {
    const s = new Sprite(join(ROOT, "towers/beam/head_t3b.png"), 32, 32); // DISRUPTOR
    s.fillCircle(12, 16, 7, P.beam);
    s.fillRect(12, 14, 16, 4, P.beam);
    s.fillCircle(27, 16, 2, P.alert);
    ring(s, 27, 16, 4, alpha(P.alert, 0.6));
  }

  // ===== Catalyst — support aura, crystal =====
  for (const [tier, rr] of [["t1", 10], ["t2", 12]]) {
    const s = new Sprite(join(ROOT, `towers/catalyst/${tier}.png`), 32, 32);
    s.fillCircle(16, 16, 8, P.panel);
    ring(s, 16, 16, 8, P.catalyst);
    wedge(s, 16, 8, 4, 2, 8, P.catalyst);
    s.mirrorHorizontal(16);
    s.fillCircle(16, 16, 4, lighten(P.catalyst, 0.3));
    ring(s, 16, 16, rr, alpha(P.catalyst, 0.5));
  }
  {
    const s = new Sprite(join(ROOT, "towers/catalyst/t3a.png"), 32, 32); // BROAD
    s.fillCircle(16, 16, 9, P.panel);
    ring(s, 16, 16, 9, P.catalyst);
    s.fillCircle(16, 16, 5, lighten(P.catalyst, 0.3));
    ring(s, 16, 16, 13, alpha(P.catalyst, 0.55));
    ring(s, 16, 16, 15, alpha(P.catalyst, 0.3));
  }
  {
    const s = new Sprite(join(ROOT, "towers/catalyst/t3b.png"), 32, 32); // REAGENT
    s.fillCircle(16, 16, 9, P.panel);
    ring(s, 16, 16, 9, P.catalyst);
    s.fillCircle(16, 16, 6, lighten(P.catalyst, 0.4));
    for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) {
      s.fillCircle(16 + dx, 16 + dy, 2, P.catalyst);
    }
  }

  // ===== Moderator — support aura, frost emitter =====
  for (const [tier, rr] of [["t1", 10], ["t2", 12]]) {
    const s = new Sprite(join(ROOT, `towers/moderator/${tier}.png`), 32, 32);
    s.fillCircle(16, 16, 8, P.panel);
    ring(s, 16, 16, 8, P.moderator);
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      s.line(16, 16, Math.round(16 + Math.cos(ang) * 7), Math.round(16 + Math.sin(ang) * 7), P.moderator);
    }
    s.fillCircle(16, 16, 3, lighten(P.moderator, 0.3));
    ring(s, 16, 16, rr, alpha(P.moderator, 0.5));
  }
  {
    const s = new Sprite(join(ROOT, "towers/moderator/t3a.png"), 32, 32); // CRYOSTAT
    s.fillCircle(16, 16, 9, P.panel);
    ring(s, 16, 16, 9, P.moderator);
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      s.line(16, 16, Math.round(16 + Math.cos(ang) * 8), Math.round(16 + Math.sin(ang) * 8), lighten(P.moderator, 0.2));
    }
    s.fillCircle(16, 16, 4, P.electron);
    ring(s, 16, 16, 13, alpha(P.moderator, 0.4));
  }
  {
    const s = new Sprite(join(ROOT, "towers/moderator/t3b.png"), 32, 32); // CONTAINMENT
    s.fillCircle(16, 16, 9, P.panel);
    ring(s, 16, 16, 9, P.moderator);
    s.strokeRect(9, 9, 14, 14, lighten(P.moderator, 0.3));
    s.fillCircle(16, 16, 3, lighten(P.moderator, 0.3));
  }
}

// ---- projectiles --------------------------------------------------------

function projectiles() {
  {
    const s = new Sprite(join(ROOT, "fx/projectiles/energy.png"), 12, 12);
    wedge(s, 0, 6, 5, 2, 8, P.energyDmg);
    s.fillCircle(10, 6, 2, P.electron);
  }
  {
    const s = new Sprite(join(ROOT, "fx/projectiles/kinetic.png"), 12, 12);
    wedge(s, 0, 6, 5, 2, 9, P.kineticDmg);
    s.fillRect(0, 5, 3, 2, lighten(P.kineticDmg, 0.3));
  }
  {
    const s = new Sprite(join(ROOT, "fx/projectiles/nuclear.png"), 12, 12);
    s.fillCircle(4, 6, 4, P.nuclearDmg);
    wedge(s, 6, 6, 3, 2, 6, P.nuclearDmg);
    s.fillCircle(4, 6, 2, lighten(P.nuclearDmg, 0.35));
  }
}

// ---- matter ---------------------------------------------------------------

function matter() {
  {
    const s = new Sprite(join(ROOT, "matter/nucleus_a.png"), 28, 28);
    s.fillCircle(14, 14, 10, P.atomI);
    ring(s, 14, 14, 10, darken(P.atomI, 0.25));
    s.fillCircle(11, 11, 2, lighten(P.atomI, 0.4));
  }
  {
    const s = new Sprite(join(ROOT, "matter/nucleus_b.png"), 28, 28);
    s.fillCircle(14, 14, 10, P.atomII);
    ring(s, 14, 14, 10, darken(P.atomII, 0.25));
    s.fillCircle(11, 11, 2, lighten(P.atomII, 0.4));
  }
  {
    const s = new Sprite(join(ROOT, "matter/bond_stick.png"), 18, 6);
    s.fillRect(2, 2, 14, 2, P.bond);
    s.fillCircle(2, 3, 2, P.bond);
    s.fillCircle(16, 3, 2, P.bond);
  }
  {
    const s = new Sprite(join(ROOT, "matter/heavy_nucleus.png"), 30, 30);
    s.fillCircle(15, 15, 13, darken(P.heavy, 0.35));
    ring(s, 15, 15, 13, lighten(P.heavy, 0.15));
    s.fillCircle(15, 15, 9, P.heavy);
    s.fillCircle(15, 15, 4, lighten(P.heavy, 0.3));
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2 + 0.3;
      const x0 = Math.round(15 + Math.cos(ang) * 5);
      const y0 = Math.round(15 + Math.sin(ang) * 5);
      const x1 = Math.round(15 + Math.cos(ang) * 12);
      const y1 = Math.round(15 + Math.sin(ang) * 12);
      s.line(x0, y0, x1, y1, darken(P.heavy, 0.15));
    }
  }
  {
    const s = new Sprite(join(ROOT, "matter/inert_shroud.png"), 28, 28);
    s.fillCircle(14, 14, 12, alpha(P.inert, 0.85));
    ring(s, 14, 14, 12, darken(P.inert, 0.3));
    for (const [dx, dy, r] of [[-5, -4, 3], [5, 3, 3], [3, -6, 2], [-4, 6, 2]]) {
      s.fillCircle(14 + dx, 14 + dy, r, alpha(darken(P.inert, 0.15), 0.7));
    }
    s.line(9, 14, 19, 14, darken(P.inert, 0.4));
    s.line(14, 9, 14, 19, darken(P.inert, 0.4));
  }
  {
    const s = new Sprite(join(ROOT, "matter/boss_core.png"), 48, 48);
    s.fillCircle(24, 24, 21, darken(P.boss, 0.3));
    ring(s, 24, 24, 21, lighten(P.boss, 0.2));
    s.fillCircle(24, 24, 15, P.boss);
    s.fillCircle(24, 24, 7, lighten(P.boss, 0.25));
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      const x0 = Math.round(24 + Math.cos(ang) * 8);
      const y0 = Math.round(24 + Math.sin(ang) * 8);
      const x1 = Math.round(24 + Math.cos(ang) * 19);
      const y1 = Math.round(24 + Math.sin(ang) * 19);
      s.line(x0, y0, x1, y1, darken(P.boss, 0.1));
    }
  }
}

// ---- HUD icons --------------------------------------------------------

function icons() {
  {
    const s = new Sprite(join(ROOT, "icons/energy.png"), 16, 16);
    s.line(9, 1, 4, 9, P.energy);
    s.line(4, 9, 8, 9, P.energy);
    s.line(8, 9, 6, 15, P.energy);
    s.line(6, 15, 13, 6, P.energy);
    s.line(13, 6, 9, 6, P.energy);
    s.line(9, 6, 9, 1, P.energy);
  }
  {
    const s = new Sprite(join(ROOT, "icons/integrity.png"), 16, 16);
    s.line(8, 1, 14, 4, P.integrity);
    s.line(14, 4, 14, 9, P.integrity);
    s.line(14, 9, 8, 15, P.integrity);
    s.line(8, 15, 2, 9, P.integrity);
    s.line(2, 9, 2, 4, P.integrity);
    s.line(2, 4, 8, 1, P.integrity);
    s.fillCircle(8, 8, 2, P.integrity);
  }

  const towerGlyph = {
    emitter: P.emitter,
    ionizer: P.energyDmg,
    cleaver: P.kineticDmg,
    reactor: P.nuclearDmg,
    beam: P.beam,
    catalyst: P.catalyst,
    moderator: P.moderator,
  };
  for (const [name, color] of Object.entries(towerGlyph)) {
    const s = new Sprite(join(ROOT, `icons/towers/${name}.png`), 16, 16);
    s.fillCircle(8, 8, 6, P.panel);
    ring(s, 8, 8, 6, color);
    s.fillCircle(8, 8, 3, color);
  }

  const matterGlyph = ["atom", "dimer", "polymer", "noble", "isotope", "chelate", "shroud", "boss"];
  for (const name of matterGlyph) {
    const s = new Sprite(join(ROOT, `icons/matter/${name}.png`), 16, 16);
    if (name === "atom") {
      s.fillCircle(8, 8, 5, P.atomI);
      ring(s, 8, 8, 5, darken(P.atomI, 0.2));
    } else if (name === "dimer") {
      s.fillCircle(6, 8, 4, P.atomI);
      s.fillCircle(11, 8, 4, P.atomII);
      s.line(6, 8, 11, 8, P.bond);
    } else if (name === "polymer") {
      s.fillCircle(4, 5, 3, P.atomI);
      s.fillCircle(10, 4, 3, P.atomII);
      s.fillCircle(12, 10, 3, P.atomI);
      s.fillCircle(5, 11, 3, P.atomII);
      s.line(4, 5, 10, 4, P.bond);
      s.line(10, 4, 12, 10, P.bond);
      s.line(12, 10, 5, 11, P.bond);
    } else if (name === "noble") {
      s.fillCircle(8, 8, 5, P.inert);
      ring(s, 8, 8, 7, alpha(P.inert, 0.5));
    } else if (name === "isotope") {
      s.fillCircle(8, 8, 5, P.heavy);
      for (let a = 0; a < 3; a++) {
        const ang = (a / 3) * Math.PI * 2;
        s.line(8, 8, Math.round(8 + Math.cos(ang) * 7), Math.round(8 + Math.sin(ang) * 7), darken(P.heavy, 0.1));
      }
    } else if (name === "chelate") {
      s.fillCircle(6, 8, 4, P.inert);
      s.fillCircle(11, 8, 4, P.inert);
      s.line(6, 8, 11, 8, P.bond);
      ring(s, 8, 8, 7, alpha(P.inert, 0.4));
    } else if (name === "shroud") {
      s.fillCircle(8, 8, 5, P.heavy);
      ring(s, 8, 8, 7, alpha(P.inert, 0.6));
    } else if (name === "boss") {
      s.fillCircle(8, 8, 6, P.boss);
      s.fillCircle(8, 8, 3, lighten(P.boss, 0.3));
    }
  }
}

board();
towers();
projectiles();
matter();
icons();
console.log("sprites done");
