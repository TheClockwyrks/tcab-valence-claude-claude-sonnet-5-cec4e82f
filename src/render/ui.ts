import { PALETTE, monoFont } from "./palette";

export interface HitRegion {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  data?: any;
}

export class UiFrame {
  regions: HitRegion[] = [];
  hoverId: string | null = null;

  begin(hoverX: number, hoverY: number) {
    this.regions = [];
    this.hoverX = hoverX;
    this.hoverY = hoverY;
  }
  private hoverX = -1;
  private hoverY = -1;

  add(r: HitRegion): boolean {
    this.regions.push(r);
    return this.hoverX >= r.x && this.hoverX <= r.x + r.w && this.hoverY >= r.y && this.hoverY <= r.y + r.h;
  }

  hitTest(x: number, y: number): HitRegion | null {
    for (let i = this.regions.length - 1; i >= 0; i--) {
      const r = this.regions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
    }
    return null;
  }
}

export function drawPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string = PALETTE.panel) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: { size?: number; color?: string; weight?: string | number; align?: CanvasTextAlign; baseline?: CanvasTextBaseline } = {}
) {
  ctx.font = monoFont(opts.size ?? 13, opts.weight ?? 400);
  ctx.fillStyle = opts.color ?? PALETTE.textPrimary;
  ctx.textAlign = opts.align ?? "left";
  ctx.textBaseline = opts.baseline ?? "alphabetic";
  ctx.fillText(text, x, y);
}

export function drawButton(
  ctx: CanvasRenderingContext2D,
  ui: UiFrame,
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  opts: { active?: boolean; disabled?: boolean; accent?: string; data?: any; fontSize?: number } = {}
): boolean {
  const hovered = ui.add({ id, x, y, w, h, data: opts.data });
  const accent = opts.accent ?? PALETTE.textPrimary;
  ctx.fillStyle = opts.disabled ? "#0c1117" : opts.active ? accent : hovered ? "#1a2330" : PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = opts.disabled ? PALETTE.textTertiary : accent;
  ctx.globalAlpha = opts.disabled ? 0.4 : 1;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  drawText(ctx, label, x + w / 2, y + h / 2 + (opts.fontSize ?? 13) * 0.32, {
    size: opts.fontSize ?? 13,
    align: "center",
    color: opts.disabled ? PALETTE.textTertiary : opts.active ? PALETTE.void : PALETTE.textPrimary,
  });
  ctx.globalAlpha = 1;
  return hovered && !opts.disabled;
}
