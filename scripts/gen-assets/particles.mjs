import { join } from "node:path";
import { Particles } from "./lib.mjs";
import { PALETTE, lighten } from "./palette.mjs";

const ROOT = "/work/assets/fx";
const P = PALETTE;

function radialBurst(name, opts) {
  const {
    field = 100,
    duration = 500,
    count = 16,
    lifetime = 350,
    lifetimeSpread = 60,
    speed = 100,
    speedSpread = 30,
    sizeFrom = 1.3,
    sizeTo = 0,
    colorGradient,
    radial = 0,
    drag = 1.0,
    gravity = 0,
    rotation,
    stretch,
    coneAngle = 360,
  } = opts;
  const p = new Particles(join(ROOT, `${name}.system.json`), {
    width: field,
    height: field,
    durationMs: duration,
    fps: 30,
  });
  p.addEmitter("burst", {
    shape: "point",
    x: field / 2,
    y: field / 2,
    lifetime,
    lifetimeSpread,
    speed,
    speedSpread,
    dirX: 0,
    dirY: 1,
    coneAngle,
    burst: count,
    at: 0,
  });
  p.setParticle("burst", {
    sizeCurve: "ease-out",
    sizeFrom,
    sizeTo,
    opacityCurve: "linear",
    opacityFrom: 1,
    opacityTo: 0,
    colorGradient,
    ...(rotation != null ? { rotation } : {}),
    ...(stretch != null ? { stretch } : {}),
  });
  p.setForces({ radial, drag, gravity });
  p.render();
}

// --- strip spark: a sharp burst when a shot strips a shell, tinted per damage type ---
radialBurst("strip_spark_energy", {
  field: 60, duration: 350, count: 10, lifetime: 200, lifetimeSpread: 40,
  speed: 80, speedSpread: 20, sizeFrom: 1.2, sizeTo: 0,
  colorGradient: `${P.electron}@0,${P.energyDmg}@1`, drag: 2.0,
});
radialBurst("strip_spark_kinetic", {
  field: 60, duration: 350, count: 10, lifetime: 200, lifetimeSpread: 40,
  speed: 90, speedSpread: 25, sizeFrom: 1.2, sizeTo: 0,
  colorGradient: `${P.electron}@0,${P.kineticDmg}@1`, drag: 2.0,
});
radialBurst("strip_spark_nuclear", {
  field: 60, duration: 350, count: 10, lifetime: 200, lifetimeSpread: 40,
  speed: 85, speedSpread: 25, sizeFrom: 1.2, sizeTo: 0,
  colorGradient: `${P.electron}@0,${P.nuclearDmg}@1`, drag: 2.0,
});

// --- bond-snap shards: a scatter of shards when a bonded cluster sheds an atom ---
radialBurst("bond_snap", {
  field: 90, duration: 600, count: 12, lifetime: 460, lifetimeSpread: 80,
  speed: 95, speedSpread: 30, sizeFrom: 1.3, sizeTo: 0.2,
  colorGradient: `${lighten(P.bond, 0.3)}@0,${P.bond}@0.6,${P.atomII}@1`,
  drag: 0.9, gravity: 50, rotation: 220, stretch: 1.3,
});

// --- split flash: a bright radioactive burst on isotope/boss decay ---
radialBurst("split_flash", {
  field: 120, duration: 380, count: 20, lifetime: 300, lifetimeSpread: 60,
  speed: 150, speedSpread: 40, sizeFrom: 2.0, sizeTo: 0,
  colorGradient: `${lighten(P.heavy, 0.4)}@0,${P.heavy}@0.5,${P.alert}@1`,
  radial: 70, drag: 1.4,
});

// --- neutralize burst: an energy-release burst when a unit is fully stripped ---
radialBurst("neutralize_burst", {
  field: 100, duration: 450, count: 20, lifetime: 380, lifetimeSpread: 60,
  speed: 100, speedSpread: 30, sizeFrom: 1.6, sizeTo: 0,
  colorGradient: `${P.electron}@0,${P.energy}@0.6,${lighten(P.energy, -0.2)}@1`,
  radial: 40, drag: 1.1,
});

// --- reveal pulse: a brief pulse when a detector reveals an inert unit ---
{
  const field = 70;
  const p = new Particles(join(ROOT, "reveal_pulse.system.json"), {
    width: field, height: field, durationMs: 320, fps: 30,
  });
  p.addEmitter("ring", {
    shape: "disc", x: field / 2, y: field / 2, radius: 16,
    lifetime: 240, lifetimeSpread: 20, speed: 26, speedSpread: 10,
    dirX: 0, dirY: 1, coneAngle: 360, burst: 14, at: 0,
  });
  p.setParticle("ring", {
    sizeCurve: "ease-out", sizeFrom: 1.1, sizeTo: 0.4,
    opacityCurve: "ease-out", opacityFrom: 0.9, opacityTo: 0,
    colorGradient: `${lighten(P.catalyst, 0.3)}@0,${P.catalyst}@1`,
  });
  p.setForces({ drag: 1.8 });
  p.render();
}

// --- tower muzzle / impact flash, tinted per damage type ---
radialBurst("muzzle_energy", {
  field: 50, duration: 220, count: 8, lifetime: 150, lifetimeSpread: 20,
  speed: 55, speedSpread: 15, sizeFrom: 1.0, sizeTo: 0,
  colorGradient: `${P.electron}@0,${P.energyDmg}@1`, drag: 2.4,
});
radialBurst("muzzle_kinetic", {
  field: 50, duration: 220, count: 8, lifetime: 150, lifetimeSpread: 20,
  speed: 55, speedSpread: 15, sizeFrom: 1.0, sizeTo: 0,
  colorGradient: `${P.electron}@0,${P.kineticDmg}@1`, drag: 2.4,
});
radialBurst("muzzle_nuclear", {
  field: 50, duration: 220, count: 8, lifetime: 150, lifetimeSpread: 20,
  speed: 55, speedSpread: 15, sizeFrom: 1.0, sizeTo: 0,
  colorGradient: `${P.electron}@0,${P.nuclearDmg}@1`, drag: 2.4,
});

// --- collector leak: an alert burst when a unit reaches the collector ---
radialBurst("collector_leak", {
  field: 90, duration: 420, count: 16, lifetime: 340, lifetimeSpread: 50,
  speed: 95, speedSpread: 30, sizeFrom: 1.3, sizeTo: 0,
  colorGradient: `${lighten(P.alert, 0.3)}@0,${P.alert}@0.6,${P.integrity}@1`,
  radial: 55, drag: 1.3,
});

console.log("particles done");
