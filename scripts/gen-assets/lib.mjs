import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

const SCRATCH = "/tmp/valence-assetgen";
let scratchCounter = 0;

function scratchDir(name) {
  const dir = join(SCRATCH, `${name}-${scratchCounter++}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function ensureDir(path) {
  mkdirSync(dirname(path), { recursive: true });
}

function run(bin, args) {
  try {
    execFileSync(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    console.error(`FAILED: ${bin} ${args.join(" ")}`);
    console.error(e.stdout?.toString());
    console.error(e.stderr?.toString());
    throw e;
  }
}

/** A single-image `draw` canvas. Call ops in order, output lands at `outPath` (a PNG). */
export class Sprite {
  constructor(outPath, width, height, background = "transparent") {
    this.outPath = outPath;
    ensureDir(outPath);
    const dir = scratchDir("sprite");
    this.config = join(dir, "config.json");
    writeFileSync(
      this.config,
      JSON.stringify({
        width,
        height,
        background,
        actions: join(dir, "actions.json"),
        preview: outPath,
      })
    );
    run("draw", ["init", "--config", this.config]);
  }
  fillBackground(color) {
    run("draw", ["fill-background", "--config", this.config, "--color", color]);
    return this;
  }
  fillRect(x, y, w, h, color) {
    run("draw", [
      "fill-rect", "--config", this.config,
      "--x", x, "--y", y, "--width", w, "--height", h, "--color", color,
    ].map(String));
    return this;
  }
  strokeRect(x, y, w, h, color) {
    run("draw", [
      "stroke-rect", "--config", this.config,
      "--x", x, "--y", y, "--width", w, "--height", h, "--color", color,
    ].map(String));
    return this;
  }
  line(x0, y0, x1, y1, color) {
    run("draw", [
      "line", "--config", this.config,
      "--x0", x0, "--y0", y0, "--x1", x1, "--y1", y1, "--color", color,
    ].map(String));
    return this;
  }
  fillCircle(cx, cy, r, color) {
    run("draw", [
      "fill-circle", "--config", this.config,
      "--cx", cx, "--cy", cy, "--r", r, "--color", color,
    ].map(String));
    return this;
  }
  strokeCircle(cx, cy, r, color) {
    run("draw", [
      "stroke-circle", "--config", this.config,
      "--cx", cx, "--cy", cy, "--r", r, "--color", color,
    ].map(String));
    return this;
  }
  setPixel(x, y, color) {
    run("draw", ["set-pixel", "--config", this.config, "--x", x, "--y", y, "--color", color].map(String));
    return this;
  }
  floodFill(x, y, color) {
    run("draw", ["flood-fill", "--config", this.config, "--x", x, "--y", y, "--color", color].map(String));
    return this;
  }
  mirrorHorizontal(axisX) {
    run("draw", ["mirror-horizontal", "--config", this.config, "--axis-x", String(axisX)]);
    return this;
  }
}

/** A multi-frame `draw-sheet` canvas. `frame(i)` returns a chainable op proxy for frame i.
 * Call `.finish()` at the end to render each frame's PNG. */
export class Sheet {
  constructor(outDirOrPrefix, width, height, frameCount, background = "transparent") {
    this.width = width;
    this.height = height;
    this.frameCount = frameCount;
    this.outPrefix = outDirOrPrefix;
    const dir = scratchDir("sheet");
    this.config = join(dir, "config.json");
    this.actionsPath = join(dir, "actions.json");
    writeFileSync(
      this.config,
      JSON.stringify({
        width,
        height,
        background,
        frames: Array.from({ length: frameCount }, (_, i) => i),
        actions: this.actionsPath,
        preview: join(dir, "preview.png"),
      })
    );
    run("draw-sheet", ["init", "--config", this.config]);
  }
  op(frame, name, args) {
    run("draw-sheet", [name, "--config", this.config, "--frame", String(frame), ...args]);
    return this;
  }
  fillCircle(frame, cx, cy, r, color) {
    return this.op(frame, "fill-circle", ["--cx", cx, "--cy", cy, "--r", r, "--color", color].map(String));
  }
  strokeCircle(frame, cx, cy, r, color) {
    return this.op(frame, "stroke-circle", ["--cx", cx, "--cy", cy, "--r", r, "--color", color].map(String));
  }
  fillRect(frame, x, y, w, h, color) {
    return this.op(frame, "fill-rect", ["--x", x, "--y", y, "--width", w, "--height", h, "--color", color].map(String));
  }
  line(frame, x0, y0, x1, y1, color) {
    return this.op(frame, "line", ["--x0", x0, "--y0", y0, "--x1", x1, "--y1", y1, "--color", color].map(String));
  }
  setPixel(frame, x, y, color) {
    return this.op(frame, "set-pixel", ["--x", x, "--y", y, "--color", color].map(String));
  }
  mirrorHorizontal(frame, axisX) {
    return this.op(frame, "mirror-horizontal", ["--axis-x", String(axisX)]);
  }
  /** Render every frame's final PNG to `<outPrefix>/frame0.png`, `frame1.png`, ... */
  finish() {
    ensureDir(join(this.outPrefix, "x"));
    for (let i = 0; i < this.frameCount; i++) {
      run("draw-sheet", [
        "render",
        "--actions", this.actionsPath,
        "--frame", String(i),
        "--out", join(this.outPrefix, `frame${i}.png`),
        "--width", String(this.width),
        "--height", String(this.height),
        "--background", "transparent",
      ]);
    }
  }
}

/** An authored `particle-2d` system. Emits a `system.json` at `outPath`. */
export class Particles {
  constructor(outPath, { width, height, durationMs, fps = 30, loop = false }) {
    ensureDir(outPath);
    const dir = scratchDir("particles");
    this.config = join(dir, "config.json");
    writeFileSync(
      this.config,
      JSON.stringify({
        width,
        height,
        duration_ms: durationMs,
        fps,
        dimensions: 2,
        actions: join(dir, "actions.json"),
        preview: join(dir, "preview.gif"),
        system: outPath,
      })
    );
    run("particle-2d", ["init", "--config", this.config]);
    run("particle-2d", ["set-timeline", "--config", this.config, "--loop", String(loop)]);
  }
  addEmitter(name, opts) {
    const args = ["add-emitter", "--config", this.config, "--name", name, "--shape", opts.shape,
      "--x", opts.x, "--y", opts.y, "--lifetime", opts.lifetime, "--speed", opts.speed];
    if (opts.radius != null) args.push("--radius", opts.radius);
    if (opts.sizeX != null) args.push("--size-x", opts.sizeX);
    if (opts.sizeY != null) args.push("--size-y", opts.sizeY);
    if (opts.rate != null) args.push("--rate", opts.rate);
    if (opts.burst != null) args.push("--burst", opts.burst);
    if (opts.at != null) args.push("--at", opts.at);
    if (opts.lifetimeSpread != null) args.push("--lifetime-spread", opts.lifetimeSpread);
    if (opts.speedSpread != null) args.push("--speed-spread", opts.speedSpread);
    if (opts.dirX != null) args.push("--dir-x", opts.dirX);
    if (opts.dirY != null) args.push("--dir-y", opts.dirY);
    if (opts.coneAngle != null) args.push("--cone-angle", opts.coneAngle);
    if (opts.seed != null) args.push("--seed", opts.seed);
    run("particle-2d", args.map(String));
    return this;
  }
  setForces(opts) {
    const args = ["set-forces", "--config", this.config];
    if (opts.emitter) args.push("--emitter", opts.emitter);
    if (opts.gravity != null) args.push("--gravity", opts.gravity);
    if (opts.drag != null) args.push("--drag", opts.drag);
    if (opts.radial != null) args.push("--radial", opts.radial);
    if (opts.vortex != null) args.push("--vortex", opts.vortex);
    if (opts.turbulence != null) args.push("--turbulence", opts.turbulence);
    if (opts.wind != null) args.push("--wind", opts.wind);
    run("particle-2d", args.map(String));
    return this;
  }
  setParticle(emitter, opts) {
    const args = ["set-particle", "--config", this.config, "--emitter", emitter];
    if (opts.sizeCurve) args.push("--size-curve", opts.sizeCurve);
    if (opts.sizeFrom != null) args.push("--size-from", opts.sizeFrom);
    if (opts.sizeTo != null) args.push("--size-to", opts.sizeTo);
    if (opts.opacityCurve) args.push("--opacity-curve", opts.opacityCurve);
    if (opts.opacityFrom != null) args.push("--opacity-from", opts.opacityFrom);
    if (opts.opacityTo != null) args.push("--opacity-to", opts.opacityTo);
    if (opts.colorGradient) args.push("--color-gradient", opts.colorGradient);
    if (opts.rotation != null) args.push("--rotation", opts.rotation);
    if (opts.stretch != null) args.push("--stretch", opts.stretch);
    run("particle-2d", args.map(String));
    return this;
  }
  addSubEmitter(parent, on, emitter) {
    run("particle-2d", ["add-subemitter", "--config", this.config, "--parent", parent, "--on", on, "--emitter", emitter]);
    return this;
  }
  render() {
    run("particle-2d", ["render", "--config", this.config]);
    return this;
  }
}

function commonSynthOps(bin, config) {
  return {
    addVoice(name, opts) {
      const args = ["add-voice", "--config", config, "--name", name, "--wave", opts.wave, "--dur", opts.dur];
      if (opts.freq != null) args.push("--freq", opts.freq);
      if (opts.gain != null) args.push("--gain", opts.gain);
      if (opts.pan != null) args.push("--pan", opts.pan);
      if (opts.start != null) args.push("--start", opts.start);
      run(bin, args.map(String));
    },
    setEnvelope(voice, opts) {
      const args = ["set-envelope", "--config", config, "--voice", voice];
      if (opts.env) args.push("--env", opts.env);
      if (opts.attack != null) args.push("--attack", opts.attack);
      if (opts.decay != null) args.push("--decay", opts.decay);
      if (opts.sustain != null) args.push("--sustain", opts.sustain);
      if (opts.release != null) args.push("--release", opts.release);
      run(bin, args.map(String));
    },
    setPitch(voice, slideTo, over) {
      run(bin, ["set-pitch", "--config", config, "--voice", voice, "--slide-to", String(slideTo), "--over", String(over)]);
    },
    addVibrato(voice, rate, depth) {
      run(bin, ["add-vibrato", "--config", config, "--voice", voice, "--rate", String(rate), "--depth", String(depth)]);
    },
    addArpeggio(voice, rate, depth) {
      run(bin, ["add-arpeggio", "--config", config, "--voice", voice, "--rate", String(rate), "--depth", String(depth)]);
    },
    addFm(voice, args_) {
      run(bin, ["add-fm", "--config", config, "--voice", voice, ...args_]);
    },
    addFilter(opts) {
      const args = ["add-filter", "--config", config, "--type", opts.type, "--cutoff", opts.cutoff];
      if (opts.voice) args.push("--voice", opts.voice);
      if (opts.bus) args.push("--bus", opts.bus);
      if (opts.sweepTo != null) args.push("--sweep-to", opts.sweepTo);
      if (opts.over != null) args.push("--over", opts.over);
      if (opts.resonance != null) args.push("--resonance", opts.resonance);
      run(bin, args.map(String));
    },
    addDistortion(opts) {
      const args = ["add-distortion", "--config", config, "--drive", opts.drive];
      if (opts.voice) args.push("--voice", opts.voice);
      if (opts.bus) args.push("--bus", opts.bus);
      run(bin, args.map(String));
    },
    addBitcrush(opts) {
      const args = ["add-bitcrush", "--config", config];
      if (opts.voice) args.push("--voice", opts.voice);
      if (opts.bus) args.push("--bus", opts.bus);
      if (opts.bits != null) args.push("--bits", opts.bits);
      run(bin, args.map(String));
    },
    addReverb(opts = {}) {
      const args = ["add-reverb", "--config", config];
      if (opts.bus) args.push("--bus", opts.bus);
      if (opts.size != null) args.push("--size", opts.size);
      if (opts.mix != null) args.push("--mix", opts.mix);
      run(bin, args.map(String));
    },
    addDelay(opts) {
      const args = ["add-delay", "--config", config];
      if (opts.bus) args.push("--bus", opts.bus);
      if (opts.time != null) args.push("--time", opts.time);
      if (opts.feedback != null) args.push("--feedback", opts.feedback);
      if (opts.mix != null) args.push("--mix", opts.mix);
      run(bin, args.map(String));
    },
    addCompressor(threshold, ratio, opts = {}) {
      const args = ["add-compressor", "--config", config, "--threshold", String(threshold), "--ratio", String(ratio)];
      if (opts.bus) args.push("--bus", opts.bus);
      run(bin, args.map(String));
    },
  };
}

/** A procedural `sfx-synth` sound effect. */
export class SynthSfx {
  constructor(outPath, { sampleRate = 44100, channels = "mono", maxDurationMs = 2000, seed = 1 } = {}) {
    ensureDir(outPath);
    const dir = scratchDir("sfx-synth");
    this.config = join(dir, "config.json");
    writeFileSync(
      this.config,
      JSON.stringify({
        sample_rate: sampleRate,
        channels,
        max_duration_ms: maxDurationMs,
        seed,
        actions: join(dir, "actions.json"),
        preview: join(dir, "preview.png"),
        wav: outPath,
      })
    );
    run("sfx-synth", ["init", "--config", this.config]);
    Object.assign(this, commonSynthOps("sfx-synth", this.config));
  }
  render() {
    run("sfx-synth", ["render", "--config", this.config]);
    return this;
  }
}

/** A sampled `sfx-sample` sound effect, mixed over the baked pack. */
export class SampleSfx {
  constructor(outPath, { sampleRate = 44100, channels = "mono", maxDurationMs = 2500, seed = 1, pack = "/opt/sample-packs/pack" } = {}) {
    ensureDir(outPath);
    const dir = scratchDir("sfx-sample");
    this.config = join(dir, "config.json");
    writeFileSync(
      this.config,
      JSON.stringify({
        sample_rate: sampleRate,
        channels,
        max_duration_ms: maxDurationMs,
        seed,
        sample_pack: pack,
        actions: join(dir, "actions.json"),
        preview: join(dir, "preview.png"),
        wav: outPath,
      })
    );
    run("sfx-sample", ["init", "--config", this.config]);
    Object.assign(this, commonSynthOps("sfx-sample", this.config));
  }
  addSample(name, opts = {}) {
    const args = ["add-sample", "--config", this.config, "--name", name, "--t", opts.t ?? 0];
    if (opts.gain != null) args.push("--gain", opts.gain);
    if (opts.pitch != null) args.push("--pitch", opts.pitch);
    if (opts.trim) args.push("--trim", opts.trim);
    if (opts.fadeIn != null) args.push("--fade-in", opts.fadeIn);
    if (opts.fadeOut != null) args.push("--fade-out", opts.fadeOut);
    if (opts.reverse) args.push("--reverse");
    run("sfx-sample", args.map(String));
    return this;
  }
  render() {
    run("sfx-sample", ["render", "--config", this.config]);
    return this;
  }
}

/** A sequenced `music` piece over the baked instrument bank. */
export class MusicPiece {
  constructor(outWavPath, outMidPath, { sampleRate = 44100, channels = "stereo", maxDurationMs = 20000, seed = 1, bank = "/opt/instrument-banks/gm-lite" } = {}) {
    ensureDir(outWavPath);
    ensureDir(outMidPath);
    const dir = scratchDir("music");
    this.config = join(dir, "config.json");
    writeFileSync(
      this.config,
      JSON.stringify({
        sample_rate: sampleRate,
        channels,
        max_duration_ms: maxDurationMs,
        seed,
        instrument_bank: bank,
        actions: join(dir, "actions.json"),
        preview: join(dir, "preview.png"),
        wav: outWavPath,
        mid: outMidPath,
      })
    );
    run("music", ["init", "--config", this.config]);
  }
  setTempo(bpm) {
    run("music", ["set-tempo", "--config", this.config, "--bpm", String(bpm)]);
    return this;
  }
  setTimeSignature(num, den) {
    run("music", ["set-time-signature", "--config", this.config, "--num", String(num), "--den", String(den)]);
    return this;
  }
  defineTrack(name, instrument) {
    run("music", ["define-track", "--config", this.config, "--name", name, "--instrument", instrument]);
    return this;
  }
  addNote(track, pitch, t, dur, velocity) {
    const args = ["add-note", "--config", this.config, "--track", track, "--pitch", String(pitch), "--t", String(t), "--dur", String(dur)];
    if (velocity != null) args.push("--velocity", String(velocity));
    run("music", args);
    return this;
  }
  setTrackFx(track, opts) {
    const args = ["set-track-fx", "--config", this.config, "--track", track];
    if (opts.gain != null) args.push("--gain", opts.gain);
    if (opts.pan != null) args.push("--pan", opts.pan);
    if (opts.reverb != null) args.push("--reverb", opts.reverb);
    if (opts.env) args.push("--env", opts.env);
    run("music", args.map(String));
    return this;
  }
  render() {
    run("music", ["render", "--config", this.config]);
    return this;
  }
}

export function cleanScratch() {
  rmSync(SCRATCH, { recursive: true, force: true });
}
