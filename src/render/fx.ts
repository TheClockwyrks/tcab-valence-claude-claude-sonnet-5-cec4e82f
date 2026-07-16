import { ParticleCanvasPlayer } from "@test-cabinet/particle-runtime/canvas";
import { system } from "./assets";

const ADDITIVE = new Set([
  "strip_spark_energy",
  "strip_spark_kinetic",
  "strip_spark_nuclear",
  "split_flash",
  "neutralize_burst",
  "reveal_pulse",
  "muzzle_energy",
  "muzzle_kinetic",
  "muzzle_nuclear",
]);

interface ActiveFx {
  x: number;
  y: number;
  scale: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  player: ParticleCanvasPlayer;
  elapsedMs: number;
  durationMs: number;
  loop: boolean;
}

export class FxManager {
  private active: ActiveFx[] = [];

  spawn(name: string, x: number, y: number, scale = 1) {
    let sys: any;
    try {
      sys = system(name);
    } catch {
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = sys.field.width;
    canvas.height = sys.field.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const player = new ParticleCanvasPlayer(sys, ctx, {
      composite: ADDITIVE.has(name) ? "lighter" : "source-over",
    });
    this.active.push({ x, y, scale, canvas, ctx, player, elapsedMs: 0, durationMs: sys.durationMs, loop: !!sys.loop });
    if (this.active.length > 80) this.active.shift();
  }

  update(dtSeconds: number) {
    for (const a of this.active) {
      a.elapsedMs += dtSeconds * 1000;
      a.player.update(dtSeconds);
    }
    this.active = this.active.filter((a) => a.loop || a.elapsedMs < a.durationMs + 60);
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const a of this.active) {
      const w = a.canvas.width * a.scale;
      const h = a.canvas.height * a.scale;
      ctx.drawImage(a.canvas, a.x - w / 2, a.y - h / 2, w, h);
    }
  }

  get count() {
    return this.active.length;
  }
}
