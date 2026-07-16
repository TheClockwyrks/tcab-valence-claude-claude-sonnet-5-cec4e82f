import { join } from "node:path";
import { Sheet } from "./lib.mjs";
import { PALETTE, lighten, darken, alpha } from "./palette.mjs";

const ROOT = "/work/assets";
const P = PALETTE;

// ---- orbiting electron: a single-electron pulse cycle, composited per-electron in code ----
{
  const frames = 6;
  const s = new Sheet(join(ROOT, "matter/electrons"), 8, 8, frames);
  const radii = [2, 2, 3, 3, 2, 2];
  for (let i = 0; i < frames; i++) {
    const r = radii[i];
    s.fillCircle(i, 4, 4, r, alpha(P.electron, 0.85));
    s.fillCircle(i, 4, 4, Math.max(1, r - 1), P.electron);
  }
  s.finish();
}

// ---- tower charge/fire pulses (small standalone flashes, positioned at the muzzle in code) ----
function chargePulse(name, color) {
  const frames = 4;
  const s = new Sheet(join(ROOT, `towers/fire/${name}`), 16, 16, frames);
  const radii = [2, 4, 6, 3];
  const alphas = [0.4, 0.8, 1.0, 0.35];
  for (let i = 0; i < frames; i++) {
    s.fillCircle(i, 8, 8, radii[i] + 2, alpha(color, alphas[i] * 0.4));
    s.fillCircle(i, 8, 8, radii[i], alpha(color, alphas[i]));
    s.fillCircle(i, 8, 8, Math.max(1, radii[i] - 2), alpha(P.electron, alphas[i]));
  }
  s.finish();
}
chargePulse("emitter", P.emitter);
chargePulse("ionizer", P.energyDmg);
chargePulse("beam", P.beam);

// ---- Cleaver cleaving motion: the wedge blade thrusts forward and flashes ----
{
  const frames = 4;
  const s = new Sheet(join(ROOT, "towers/fire/cleaver"), 32, 32, frames);
  const starts = [16, 13, 19, 16];
  const tints = [P.kineticDmg, lighten(P.kineticDmg, 0.15), lighten(P.kineticDmg, 0.4), P.kineticDmg];
  for (let i = 0; i < frames; i++) {
    s.fillCircle(i, 14, 16, 7, tints[i]);
    const xStart = starts[i];
    for (let k = 0; k < 6; k++) {
      const h = Math.max(1, Math.round(16 * (1 - k / 6)));
      s.fillRect(i, xStart + k * 2, Math.round(16 - h / 2), 2, h, tints[i]);
    }
  }
  s.finish();
}

// ---- Reactor rotor spin ----
{
  const frames = 4;
  const s = new Sheet(join(ROOT, "towers/fire/reactor"), 32, 32, frames);
  for (let i = 0; i < frames; i++) {
    s.fillCircle(i, 16, 16, 9, P.nuclearDmg);
    s.fillCircle(i, 16, 16, 4, P.substrate);
    const a0 = (i * 20 * Math.PI) / 180;
    for (let k = 0; k < 4; k++) {
      const ang = a0 + (k * Math.PI) / 2;
      const x = Math.round(16 + Math.cos(ang) * 8);
      const y = Math.round(16 + Math.sin(ang) * 8);
      s.fillRect(i, x - 1, y - 1, 3, 3, lighten(P.nuclearDmg, 0.3));
    }
    s.strokeCircle(i, 16, 16, 12, alpha(P.alert, 0.5));
  }
  s.finish();
}

// ---- Catalyst / Moderator ambient shimmer (aura pulse) ----
function shimmer(name, color) {
  const frames = 3;
  const s = new Sheet(join(ROOT, `towers/fire/${name}`), 32, 32, frames);
  const radii = [10, 13, 16];
  const alphas = [0.55, 0.35, 0.15];
  for (let i = 0; i < frames; i++) {
    s.fillCircle(i, 16, 16, 8, P.panel);
    s.strokeCircle(i, 16, 16, 8, color);
    s.fillCircle(i, 16, 16, 4, lighten(color, 0.3));
    s.strokeCircle(i, 16, 16, radii[i], alpha(color, alphas[i]));
  }
  s.finish();
}
shimmer("catalyst_shimmer", P.catalyst);
shimmer("moderator_shimmer", P.moderator);

// ---- Boss: unstable wobble/pulse ----
{
  const frames = 8;
  const s = new Sheet(join(ROOT, "matter/boss"), 48, 48, frames);
  for (let i = 0; i < frames; i++) {
    const t = (i / frames) * Math.PI * 2;
    const r = Math.round(15 + Math.sin(t) * 3);
    const ox = Math.round(Math.cos(t * 1.3) * 2);
    const oy = Math.round(Math.sin(t * 0.7) * 2);
    const cx = 24 + ox;
    const cy = 24 + oy;
    s.fillCircle(i, cx, cy, r + 6, darken(P.boss, 0.35));
    s.strokeCircle(i, cx, cy, r + 6, lighten(P.boss, 0.2));
    s.fillCircle(i, cx, cy, r, P.boss);
    s.fillCircle(i, cx, cy, Math.max(2, r - 8), lighten(P.boss, 0.25 + 0.1 * Math.sin(t)));
    for (let k = 0; k < 6; k++) {
      const ang = t * 0.5 + (k * Math.PI) / 3;
      const x0 = Math.round(cx + Math.cos(ang) * (r - 6));
      const y0 = Math.round(cy + Math.sin(ang) * (r - 6));
      const x1 = Math.round(cx + Math.cos(ang) * (r + 4));
      const y1 = Math.round(cy + Math.sin(ang) * (r + 4));
      s.line(i, x0, y0, x1, y1, darken(P.boss, 0.1));
    }
  }
  s.finish();
}

console.log("sheets done");
