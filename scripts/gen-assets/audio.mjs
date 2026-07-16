import { SynthSfx, SampleSfx, MusicPiece } from "./lib.mjs";

const ROOT = "/work/assets/audio";

// --- tower shot / shell strip cue ---
{
  const s = new SynthSfx(`${ROOT}/shot_strip.wav`, { maxDurationMs: 500 });
  s.addVoice("tone", { wave: "square", freq: 760, dur: 120, gain: -4 });
  s.setEnvelope("tone", { env: "pluck" });
  s.setPitch("tone", 380, 100);
  s.addFilter({ voice: "tone", type: "lowpass", cutoff: 3400, sweepTo: 1100, over: 120 });
  s.addDistortion({ voice: "tone", drive: 1.4 });
  s.render();
}

// --- bond snap (mechanical layer over a synth click) ---
{
  const s = new SampleSfx(`${ROOT}/bond_snap.wav`, { maxDurationMs: 800 });
  s.addSample("snap_transient", { t: 0, gain: 2 });
  s.addSample("mech_clank", { t: 8, gain: -4, trim: "0,180" });
  s.addVoice("click", { wave: "noise", dur: 35, gain: -6, start: 0 });
  s.setEnvelope("click", { env: "pluck" });
  s.render();
}

// --- nuclear crack (a heavy or boss decaying) ---
{
  const s = new SampleSfx(`${ROOT}/nuclear_crack.wav`, { maxDurationMs: 900 });
  s.addSample("zap_electric", { t: 0, gain: 1 });
  s.addSample("boom_low_kick", { t: 15, gain: -2 });
  s.addVoice("crack", { wave: "saw", freq: 130, dur: 260, gain: -5, start: 10 });
  s.setEnvelope("crack", { env: "punch" });
  s.setPitch("crack", 55, 240);
  s.addDistortion({ voice: "crack", drive: 3.2 });
  s.render();
}

// --- neutralize chime (a unit fully broken down) ---
{
  const s = new SynthSfx(`${ROOT}/neutralize_chime.wav`, { maxDurationMs: 900 });
  s.addVoice("n1", { wave: "triangle", freq: 523.25, dur: 200, start: 0, gain: -6 });
  s.addVoice("n2", { wave: "triangle", freq: 659.25, dur: 200, start: 90, gain: -6 });
  s.addVoice("n3", { wave: "triangle", freq: 783.99, dur: 320, start: 180, gain: -5 });
  for (const v of ["n1", "n2", "n3"]) s.setEnvelope(v, { env: "swell" });
  s.addReverb({ size: 0.45, mix: 0.3 });
  s.render();
}

// --- build / place cue ---
{
  const s = new SampleSfx(`${ROOT}/build_place.wav`, { maxDurationMs: 500 });
  s.addSample("mech_clip_load", { t: 0, gain: 0 });
  s.addVoice("blip", { wave: "triangle", freq: 320, dur: 90, start: 15, gain: -8 });
  s.setEnvelope("blip", { env: "pluck" });
  s.render();
}

// --- leak alarm (a unit reaches the collector) ---
{
  const s = new SynthSfx(`${ROOT}/leak_alarm.wav`, { maxDurationMs: 1200 });
  s.addVoice("siren", { wave: "square", freq: 500, dur: 900, gain: -7 });
  s.addVibrato("siren", 5, 4);
  s.addArpeggio("siren", 6, 7);
  s.addFilter({ voice: "siren", type: "bandpass", cutoff: 900, resonance: 3 });
  s.addDistortion({ voice: "siren", drive: 1.6 });
  s.render();
}

// --- reveal blip (a detector reveals an inert unit) ---
{
  const s = new SynthSfx(`${ROOT}/reveal_blip.wav`, { maxDurationMs: 500 });
  s.addVoice("blip", { wave: "sine", freq: 880, dur: 140, gain: -6 });
  s.setEnvelope("blip", { env: "gate" });
  s.setPitch("blip", 1300, 120);
  s.addDelay({ time: 80, feedback: 0.2, mix: 0.15 });
  s.addReverb({ size: 0.3, mix: 0.2 });
  s.render();
}

// --- reactor music bed: a driving, low, tense atmospheric loop ---
{
  const BPM = 92;
  const BARS = 8;
  const m = new MusicPiece(`${ROOT}/reactor_bed.wav`, `${ROOT}/reactor_bed.mid`, { maxDurationMs: 24000 });
  m.setTempo(BPM);
  m.setTimeSignature(4, 4);
  m.defineTrack("bass", "bass_electric");
  m.defineTrack("pad", "synth_pad");
  m.defineTrack("lead", "synth_lead");
  m.defineTrack("kick", "drum_kick");
  m.defineTrack("hat", "drum_hat_closed");

  const bassPattern = ["A1", "A1", "A1", "Eb2"];
  for (let bar = 0; bar < BARS; bar++) {
    const base = bar * 4;
    m.addNote("bass", bassPattern[0], base + 0, 0.9, 100);
    m.addNote("bass", bassPattern[1], base + 1, 0.45, 90);
    m.addNote("bass", bassPattern[1], base + 1.5, 0.45, 85);
    m.addNote("bass", bassPattern[2], base + 2, 0.9, 100);
    m.addNote("bass", bar % 2 === 1 ? bassPattern[3] : bassPattern[0], base + 3, 0.9, 95);

    m.addNote("kick", "C2", base + 0, 0.4, 110);
    m.addNote("kick", "C2", base + 2, 0.4, 100);
    m.addNote("hat", "F#2", base + 0.5, 0.2, 55);
    m.addNote("hat", "F#2", base + 1.5, 0.2, 50);
    m.addNote("hat", "F#2", base + 2.5, 0.2, 55);
    m.addNote("hat", "F#2", base + 3.5, 0.2, 50);
  }

  const padChords = [
    ["A2", "C3", "Eb3"],
    ["A2", "C3", "E3"],
  ];
  for (let bar = 0; bar < BARS; bar += 2) {
    const chord = padChords[(bar / 2) % 2];
    for (const p of chord) m.addNote("pad", p, bar * 4, 7.5, 60);
  }

  const leadNotes = [
    [3, "E4", 1.0], [7, "C4", 0.75], [11, "Eb4", 1.5],
    [15, "A4", 0.75], [19, "G4", 1.0], [23, "C4", 1.25],
    [27, "E4", 0.75], [31, "Eb4", 1.5],
  ];
  for (const [t, p, d] of leadNotes) m.addNote("lead", p, t, d, 70);

  m.setTrackFx("bass", { gain: -2, env: "punch" });
  m.setTrackFx("pad", { gain: -8, reverb: 0.4, env: "swell" });
  m.setTrackFx("lead", { gain: -10, pan: 0.15, reverb: 0.35, env: "swell" });
  m.setTrackFx("kick", { gain: -3 });
  m.setTrackFx("hat", { gain: -14, pan: -0.1 });

  m.render();
}

console.log("audio done");
