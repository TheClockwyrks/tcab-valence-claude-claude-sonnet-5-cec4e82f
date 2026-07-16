import type { MatterUnit } from "../game/types";
import { PALETTE } from "./palette";
import { Anim, Sprites } from "./assets";

function electronFrame(nowMs: number, phase: number): HTMLImageElement {
  const frames = Anim.electron;
  const idx = Math.floor((nowMs / 90 + phase * 3) % frames.length);
  return frames[idx];
}

function drawElectrons(ctx: CanvasRenderingContext2D, cx: number, cy: number, nucleusR: number, count: number, nowMs: number, unitId: number) {
  const inner = Math.min(2, count);
  const outer = Math.min(4, Math.max(0, count - 2));
  const innerR = nucleusR + 5;
  const outerR = nucleusR + 11;
  const baseAngle = (nowMs / 900) % (Math.PI * 2);
  for (let i = 0; i < inner; i++) {
    const a = baseAngle * 1.6 + (i / Math.max(1, inner)) * Math.PI * 2 + unitId * 0.7;
    const x = cx + Math.cos(a) * innerR;
    const y = cy + Math.sin(a) * innerR;
    const img = electronFrame(nowMs, unitId + i);
    ctx.drawImage(img, x - 4, y - 4, 8, 8);
  }
  for (let i = 0; i < outer; i++) {
    const a = -baseAngle * 1.1 + (i / Math.max(1, outer)) * Math.PI * 2 + unitId * 1.3;
    const x = cx + Math.cos(a) * outerR;
    const y = cy + Math.sin(a) * outerR;
    const img = electronFrame(nowMs, unitId + i + 10);
    ctx.drawImage(img, x - 4, y - 4, 8, 8);
  }
}

function drawArc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, frac: number, color: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, frac)));
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawUnit(ctx: CanvasRenderingContext2D, u: MatterUnit, x: number, y: number, nowMs: number) {
  ctx.save();
  ctx.translate(x, y);

  const hidden = u.traits.inert && !u.revealed;

  if (u.kind === "boss") {
    const frames = Anim.boss;
    const idx = Math.floor((nowMs / 110) % frames.length);
    const img = frames[idx];
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    drawArc(ctx, 0, 0, u.radius + 10, u.electrons / u.electronsMax, PALETTE.boss);
  } else if (u.traits.bonded) {
    const atoms = Math.max(1, u.clusterAtomsRemaining ?? 1);
    const ringR = 6 + atoms * 2.2;
    const positions: [number, number][] = [];
    for (let i = 0; i < atoms; i++) {
      const a = (i / atoms) * Math.PI * 2 - Math.PI / 2;
      positions.push([Math.cos(a) * ringR, Math.sin(a) * ringR]);
    }
    ctx.save();
    for (let i = 0; i < atoms; i++) {
      const [ax, ay] = positions[i];
      const [bx, by] = positions[(i + 1) % atoms];
      const stick = Sprites.bondStick;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.drawImage(stick, 0, -stick.naturalHeight / 2, Math.max(4, len), stick.naturalHeight);
      ctx.restore();
    }
    for (let i = 0; i < atoms; i++) {
      const [ax, ay] = positions[i];
      const nuc = i % 2 === 0 ? Sprites.nucleusA : Sprites.nucleusB;
      if (hidden) {
        const s = Sprites.inertShroud;
        ctx.drawImage(s, ax - s.naturalWidth / 2, ay - s.naturalHeight / 2);
      } else {
        ctx.drawImage(nuc, ax - nuc.naturalWidth / 2, ay - nuc.naturalHeight / 2);
      }
    }
    ctx.restore();
    drawArc(ctx, 0, 0, ringR + 10, (u.bondPool ?? 0) / (u.bondPoolMax || 1), PALETTE.bond);
    if (u.traits.inert && u.revealed) {
      ctx.beginPath();
      ctx.arc(0, 0, ringR + 14, 0, Math.PI * 2);
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = PALETTE.inert;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (u.traits.heavy) {
    const wobble = Math.sin(nowMs / 160 + u.id) * 1.2;
    if (hidden) {
      const s = Sprites.inertShroud;
      ctx.drawImage(s, -s.naturalWidth / 2 + wobble, -s.naturalHeight / 2, s.naturalWidth, s.naturalHeight);
    } else {
      const img = Sprites.heavyNucleus;
      ctx.drawImage(img, -img.naturalWidth / 2 + wobble, -img.naturalHeight / 2, img.naturalWidth, img.naturalHeight);
    }
    drawArc(ctx, 0, 0, u.radius + 8, u.electrons / u.electronsMax, PALETTE.heavy);
    if (u.traits.inert && u.revealed) {
      ctx.beginPath();
      ctx.arc(0, 0, u.radius + 12, 0, Math.PI * 2);
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = PALETTE.inert;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else {
    // plain atom (or noble)
    if (hidden) {
      const s = Sprites.inertShroud;
      ctx.drawImage(s, -s.naturalWidth / 2, -s.naturalHeight / 2);
    } else {
      const nuc = u.id % 2 === 0 ? Sprites.nucleusA : Sprites.nucleusB;
      ctx.drawImage(nuc, -nuc.naturalWidth / 2, -nuc.naturalHeight / 2);
      drawElectrons(ctx, 0, 0, nuc.naturalWidth / 2 - 3, Math.max(0, Math.round(u.electrons)), nowMs, u.id);
      if (u.traits.inert && u.revealed) {
        ctx.beginPath();
        ctx.arc(0, 0, nuc.naturalWidth / 2 + 13, 0, Math.PI * 2);
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = PALETTE.inert;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  if (u.markUntilMs > nowMs) {
    ctx.beginPath();
    ctx.arc(0, 0, u.radius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.alert;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.restore();
}
