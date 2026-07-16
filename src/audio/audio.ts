import { wav } from "../render/assets";

const SFX_NAMES = [
  "shot_strip",
  "bond_snap",
  "nuclear_crack",
  "neutralize_chime",
  "build_place",
  "leak_alarm",
  "reveal_blip",
] as const;

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private musicSource: AudioBufferSourceNode | null = null;
  private muted = false;
  private unlocked = false;
  private pendingLoads: Promise<void>[] = [];

  init() {
    if (this.ctx) return;
    const Ctor = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.55;
    this.musicGain.connect(this.master);

    for (const name of SFX_NAMES) this.pendingLoads.push(this.load(name));
    this.pendingLoads.push(this.load("reactor_bed"));
  }

  private async load(name: string) {
    if (!this.ctx) return;
    try {
      const res = await fetch(wav(name));
      const arr = await res.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(arr);
      this.buffers.set(name, buf);
    } catch (e) {
      console.warn(`audio load failed: ${name}`, e);
    }
  }

  /** Call on first user gesture — resumes the (possibly suspended) context and starts music. */
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.ctx?.state === "suspended") this.ctx.resume();
    this.startMusic();
  }

  play(name: string) {
    if (!this.ctx || !this.master || this.muted) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.master);
    src.start();
  }

  startMusic() {
    if (!this.ctx || !this.musicGain || this.musicSource) return;
    const buf = this.buffers.get("reactor_bed");
    if (!buf) {
      setTimeout(() => this.startMusic(), 300);
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(this.musicGain);
    src.start();
    this.musicSource = src;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 1;
  }

  get isMuted() {
    return this.muted;
  }
}

export const audio = new AudioManager();
