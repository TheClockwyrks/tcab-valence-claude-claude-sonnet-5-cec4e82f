// Canonical palette from specs/overview.md — keep in sync with scripts/gen-assets/palette.mjs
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
} as const;

export const FONT = '"Cascadia Code", "SF Mono", "Consolas", "Menlo", "DejaVu Sans Mono", monospace';

export function monoFont(size: number, weight: string | number = 400): string {
  return `${weight} ${size}px ${FONT}`;
}
