import { STAGE_W, STAGE_H } from "../game/constants";
import { PALETTE } from "./palette";

export interface Stage {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  resize(): void;
}

export function setupStage(canvas: HTMLCanvasElement): Stage {
  const rawCtx = canvas.getContext("2d", { alpha: false });
  if (!rawCtx) throw new Error("2D context unavailable");
  const ctx: CanvasRenderingContext2D = rawCtx;
  ctx.imageSmoothingEnabled = false;

  function resize() {
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const wrap = canvas.parentElement;
    const availW = wrap ? wrap.clientWidth : window.innerWidth;
    const availH = wrap ? wrap.clientHeight : window.innerHeight;
    const scale = Math.max(0.1, Math.min(availW / STAGE_W, availH / STAGE_H));
    canvas.style.width = `${Math.round(STAGE_W * scale)}px`;
    canvas.style.height = `${Math.round(STAGE_H * scale)}px`;
    const pixelW = Math.round(STAGE_W * dpr);
    const pixelH = Math.round(STAGE_H * dpr);
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  window.addEventListener("resize", resize);
  resize();

  return { canvas, ctx, resize };
}

export function clearStage(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
}

/** Convert a client-space pointer event to logical stage coordinates. */
export function toStageCoords(canvas: HTMLCanvasElement, clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * STAGE_W;
  const y = ((clientY - rect.top) / rect.height) * STAGE_H;
  return { x, y };
}
