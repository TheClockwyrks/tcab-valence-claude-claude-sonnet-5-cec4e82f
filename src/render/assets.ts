// Central asset manifest — every produced sprite/animation/particle-system/audio file,
// loaded page-relative via Vite glob imports so the build works from any base path.

const pngUrls = import.meta.glob("/assets/**/*.png", { eager: true, query: "?url", import: "default" }) as Record<
  string,
  string
>;
const wavUrls = import.meta.glob("/assets/audio/**/*.wav", { eager: true, query: "?url", import: "default" }) as Record<
  string,
  string
>;
const systemJson = import.meta.glob("/assets/fx/**/*.system.json", { eager: true, import: "default" }) as Record<
  string,
  unknown
>;

function png(path: string): string {
  const key = `/assets/${path}`;
  const url = pngUrls[key];
  if (!url) throw new Error(`missing sprite asset: ${key}`);
  return url;
}

function pngOrNull(path: string): string | null {
  return pngUrls[`/assets/${path}`] ?? null;
}

export function wav(name: string): string {
  const key = `/assets/audio/${name}.wav`;
  const url = wavUrls[key];
  if (!url) throw new Error(`missing audio asset: ${key}`);
  return url;
}

export function system(name: string): any {
  const key = `/assets/fx/${name}.system.json`;
  const sys = systemJson[key];
  if (!sys) throw new Error(`missing particle system: ${key}`);
  return sys;
}

function framesOf(dirPath: string, count: number): HTMLImageElement[] {
  const out: HTMLImageElement[] = [];
  for (let i = 0; i < count; i++) {
    const img = new Image();
    img.src = png(`${dirPath}/frame${i}.png`);
    out.push(img);
  }
  return out;
}

function loadImg(path: string): HTMLImageElement {
  const img = new Image();
  img.src = png(path);
  return img;
}

function memoize<A extends [string, 1 | 2 | 3, "A" | "B" | null]>(fn: (...args: A) => HTMLImageElement): (...args: A) => HTMLImageElement {
  const cache = new Map<string, HTMLImageElement>();
  return (...args: A) => {
    const key = args.join("|");
    let v = cache.get(key);
    if (!v) {
      v = fn(...args);
      cache.set(key, v);
    }
    return v;
  };
}

export const Sprites = {
  boardTrack: loadImg("board/track.png"),
  boardInlet: loadImg("board/inlet.png"),
  boardCollector: loadImg("board/collector.png"),

  towerBase: {
    emitter: loadImg("towers/emitter/base.png"),
    ionizer: loadImg("towers/ionizer/base.png"),
    cleaver: loadImg("towers/cleaver/base.png"),
    reactor: loadImg("towers/reactor/base.png"),
    beam: loadImg("towers/beam/base.png"),
  } as Record<string, HTMLImageElement>,

  towerHead: memoize((type: string, tier: 1 | 2 | 3, branch: "A" | "B" | null): HTMLImageElement => {
    const suffix = tier === 1 ? "t1" : tier === 2 ? "t2" : branch === "B" ? "t3b" : "t3a";
    return loadImg(`towers/${type}/head_${suffix}.png`);
  }),
  supportTower: memoize((type: string, tier: 1 | 2 | 3, branch: "A" | "B" | null): HTMLImageElement => {
    const suffix = tier === 1 ? "t1" : tier === 2 ? "t2" : branch === "B" ? "t3b" : "t3a";
    return loadImg(`towers/${type}/${suffix}.png`);
  }),

  projectile: {
    energy: loadImg("fx/projectiles/energy.png"),
    kinetic: loadImg("fx/projectiles/kinetic.png"),
    nuclear: loadImg("fx/projectiles/nuclear.png"),
  } as Record<string, HTMLImageElement>,

  nucleusA: loadImg("matter/nucleus_a.png"),
  nucleusB: loadImg("matter/nucleus_b.png"),
  bondStick: loadImg("matter/bond_stick.png"),
  heavyNucleus: loadImg("matter/heavy_nucleus.png"),
  inertShroud: loadImg("matter/inert_shroud.png"),
  bossCore: loadImg("matter/boss_core.png"),

  icons: {
    energy: loadImg("icons/energy.png"),
    integrity: loadImg("icons/integrity.png"),
    towers: {
      emitter: loadImg("icons/towers/emitter.png"),
      ionizer: loadImg("icons/towers/ionizer.png"),
      cleaver: loadImg("icons/towers/cleaver.png"),
      reactor: loadImg("icons/towers/reactor.png"),
      beam: loadImg("icons/towers/beam.png"),
      catalyst: loadImg("icons/towers/catalyst.png"),
      moderator: loadImg("icons/towers/moderator.png"),
    } as Record<string, HTMLImageElement>,
    matter: {
      atom: loadImg("icons/matter/atom.png"),
      dimer: loadImg("icons/matter/dimer.png"),
      polymer: loadImg("icons/matter/polymer.png"),
      noble: loadImg("icons/matter/noble.png"),
      isotope: loadImg("icons/matter/isotope.png"),
      chelate: loadImg("icons/matter/chelate.png"),
      shroud: loadImg("icons/matter/shroud.png"),
      boss: loadImg("icons/matter/boss.png"),
    } as Record<string, HTMLImageElement>,
  },
};

export const Anim = {
  electron: framesOf("matter/electrons", 6),
  boss: framesOf("matter/boss", 8),
  fire: {
    emitter: framesOf("towers/fire/emitter", 4),
    ionizer: framesOf("towers/fire/ionizer", 4),
    beam: framesOf("towers/fire/beam", 4),
    cleaver: framesOf("towers/fire/cleaver", 4),
    reactor: framesOf("towers/fire/reactor", 4),
    catalyst_shimmer: framesOf("towers/fire/catalyst_shimmer", 3),
    moderator_shimmer: framesOf("towers/fire/moderator_shimmer", 3),
  } as Record<string, HTMLImageElement[]>,
};

export function pngExists(path: string): boolean {
  return pngOrNull(path) != null;
}
