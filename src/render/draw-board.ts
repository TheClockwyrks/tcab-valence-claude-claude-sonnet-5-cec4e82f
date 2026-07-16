import type { MapDef } from "../game/types";
import { PALETTE } from "./palette";
import { Sprites } from "./assets";
import { BOARD_X0, BOARD_X1, BOARD_Y0, BOARD_Y1 } from "../game/constants";

export function drawBoardBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PALETTE.substrate;
  ctx.fillRect(BOARD_X0, BOARD_Y0, BOARD_X1 - BOARD_X0, BOARD_Y1 - BOARD_Y0);
}

const TRACK_SPACING = 26;

export function drawMap(ctx: CanvasRenderingContext2D, map: MapDef) {
  const tile = Sprites.boardTrack;
  const tw = tile.naturalWidth || 32;
  const th = tile.naturalHeight || 20;

  for (const path of map.paths) {
    const { points, cumLen, totalLen } = path;
    let d = 0;
    while (d < totalLen) {
      let lo = 0;
      let hi = cumLen.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cumLen[mid] <= d) lo = mid;
        else hi = mid;
      }
      const segLen = cumLen[hi] - cumLen[lo] || 1;
      const t = (d - cumLen[lo]) / segLen;
      const a = points[lo];
      const b = points[hi];
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.drawImage(tile, -tw / 2, -th / 2, tw, th);
      ctx.restore();

      d += TRACK_SPACING;
    }
  }

  for (const p of map.inlets) {
    const s = Sprites.boardInlet;
    ctx.drawImage(s, p.x - s.naturalWidth / 2, p.y - s.naturalHeight / 2);
  }
  for (const p of map.collectors) {
    const s = Sprites.boardCollector;
    ctx.drawImage(s, p.x - s.naturalWidth / 2, p.y - s.naturalHeight / 2);
  }
}

export function drawPlacementCue(ctx: CanvasRenderingContext2D, x: number, y: number, legal: boolean, range: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = legal ? "rgba(43,61,78,0.85)" : "rgba(255,90,82,0.35)";
  ctx.fill();
  ctx.strokeStyle = legal ? PALETTE.placementCue : PALETTE.alert;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, range, 0, Math.PI * 2);
  ctx.strokeStyle = legal ? "rgba(232,238,245,0.35)" : "rgba(255,90,82,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawRangeRing(ctx: CanvasRenderingContext2D, x: number, y: number, range: number, color = PALETTE.textPrimary) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, range, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.restore();
}
