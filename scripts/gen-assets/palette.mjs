// Canonical palette from specs/overview.md — keep in sync with src/render/palette.ts
function clamp255(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp255(((n >> 16) & 0xff) + 255 * amt);
  const g = clamp255(((n >> 8) & 0xff) + 255 * amt);
  const b = clamp255((n & 0xff) + 255 * amt);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function darken(hex, amt) {
  return lighten(hex, -amt);
}

export function alpha(hex, a) {
  const av = clamp255(a * 255).toString(16).padStart(2, "0");
  return `${hex}${av}`;
}

export const PALETTE = {
  void: "#090d13",
  substrate: "#10171f",
  path: "#22303e",
  pathGlow: "#3d6b8c",
  placementCue: "#2b3d4e",
  energy: "#ffcf4a",
  integrity: "#46d6e6",
  atomI: "#7fe0a0",
  atomII: "#6cb6ff",
  electron: "#eaf3ff",
  bond: "#93a6ba",
  inert: "#c4cbd6",
  heavy: "#c7e14a",
  boss: "#a45cff",
  energyDmg: "#4aa6ff",
  emitter: "#8fb9ff",
  kineticDmg: "#ff8646",
  nuclearDmg: "#ff5470",
  beam: "#c9f24a",
  catalyst: "#e267c8",
  moderator: "#46d6c2",
  alert: "#ff5a52",
  panel: "#121821",
  textPrimary: "#e8eef5",
  textSecondary: "#93a2b2",
  textTertiary: "#5d6b7a",
};
