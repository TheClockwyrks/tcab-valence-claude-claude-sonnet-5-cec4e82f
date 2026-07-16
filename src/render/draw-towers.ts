import type { Projectile, TowerInstance } from "../game/types";
import { Anim, Sprites } from "./assets";
import { PALETTE } from "./palette";
import { getTowerStats } from "../game/towers";

const SUPPORT = new Set(["catalyst", "moderator"]);

export function drawTower(ctx: CanvasRenderingContext2D, t: TowerInstance, nowMs: number, selected: boolean) {
  ctx.save();
  ctx.translate(t.x, t.y);

  if (SUPPORT.has(t.type)) {
    const img = Sprites.supportTower(t.type, t.tier, t.branch);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    const shimmer = Anim.fire[`${t.type}_shimmer`];
    if (shimmer) {
      const idx = Math.floor((nowMs / 220 + t.id) % shimmer.length);
      const s = shimmer[idx];
      ctx.globalAlpha = 0.8;
      ctx.drawImage(s, -s.naturalWidth / 2, -s.naturalHeight / 2);
      ctx.globalAlpha = 1;
    }
  } else {
    const base = Sprites.towerBase[t.type];
    ctx.drawImage(base, -base.naturalWidth / 2, -base.naturalHeight / 2);

    const firing = nowMs < t.fireFlashUntilMs;
    ctx.save();
    ctx.rotate(t.headAngle);
    if (firing && Anim.fire[t.type]) {
      const frames = Anim.fire[t.type];
      const progress = 1 - Math.max(0, t.fireFlashUntilMs - nowMs) / 220;
      const idx = Math.max(0, Math.min(frames.length - 1, Math.floor(progress * frames.length)));
      const img = frames[idx];
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    } else {
      const img = Sprites.towerHead(t.type, t.tier, t.branch);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    }
    ctx.restore();
  }
  ctx.restore();

  if (selected) {
    const stats = getTowerStats(t.type, t.tier, t.branch);
    ctx.save();
    ctx.beginPath();
    ctx.arc(t.x, t.y, stats.range, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.textPrimary;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile) {
  const img = Sprites.projectile[p.damageType];
  const angle = Math.atan2(p.vy, p.vx);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
}
