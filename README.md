# Valence

Valence is a chemistry-themed tower-defense game that runs entirely in the browser.
Unstable **matter** streams out of an **inlet** and flows along a fixed **path**
toward a **collector**; you stop it by freely placing **towers** beside the path and
breaking the matter down before it escapes. Every unit that leaks costs
**integrity**; every unit you neutralize releases the **energy** that pays for more
towers.

Matter is modeled as hit points, three damage types (**energy**, **kinetic**,
**nuclear**), and three stackable traits — **bonded** (an outer bond pool any tower
chips through), **heavy** (a radioactive isotope only kinetic/nuclear can hurt, which
decays into alpha/beta particles as it's worn down), and **inert** (untargetable until
a detector reveals it). Seven general-purpose towers each deal a damage type and each
choose one of two upgrade branches at tier III. Play the 20-round **Containment**
campaign on one of three hand-authored maps (an easy single path, a medium branching
fork, a hard set of independent tracks) until you clear the final round or run out of
integrity.

Every sprite, animation, particle effect, and sound the game plays was produced for
this build with a set of asset-generation CLI tools (`draw`, `draw-sheet`,
`particle-2d`, `sfx-synth`, `sfx-sample`, `music`) and committed under `assets/`; the
production build simply bundles those committed files — it does not invoke the
generation tools.

## Install

```sh
npm ci
```

## Develop

```sh
npm run dev
```

Opens a Vite dev server (default `http://localhost:5173`) with hot reload.

## Build

```sh
npm run build
```

Type-checks and produces a static production build in `dist/`, with `index.html` at
its root. The build uses a relative base (`base: './'`) and page-relative asset URLs
throughout, so `dist/` runs correctly when served from any sub-path, not only a
server's root.

```sh
npm run preview
```

Serves the built `dist/` locally to try the production build.

## Controls

- **Build a tower** — click a shop entry in the right panel (or press `1`–`7`), then
  click a legal spot on the board (off the paths, not overlapping another tower).
  `Esc` or right-click leaves build mode.
- **Select a tower** — click it. The inspector shows its stats and the **upgrade**
  and **sell** controls; at tier III you choose one of two branches.
- **Upgrade / sell** — the inspector's buttons, or `U` / `S` with a tower selected.
- **Targeting priority** — cycles `first → last → nearest → farthest → strongest →
  weakest` from the inspector, or press `T`.
- **Inert-priority toggle** — hunt visible inert matter first; the inspector's toggle,
  or press `I`.
- **Start / send a round** — the build panel's round control, or `Space` during a
  build phase. Sending a round early during the between-round countdown pays a bonus.
- **Pause in place** — the status bar's pause control, or `Space` during a live round;
  freezes the simulation while the board stays interactive.
- **Pause menu** — `Esc` with nothing held or selected; Resume / Restart / Quit to
  menu.
- **Speed** — cycles `1×` / `2×` / `3×`; press `F` or use the status bar / build panel
  toggle.
- **Mute** — `M` or the status bar toggle.
- **Menus** — mouse throughout, or `Up`/`Down`/`W`/`S` to move the selection and
  `Enter`/`Space` to confirm; `Esc` backs out of map select and how-to-play.

## Project layout

- `src/game/` — the simulation: matter, towers, maps, waves, economy, and the fixed-
  timestep `Simulation` engine.
- `src/render/` — Canvas 2D rendering: the board, towers, matter, HUD, menus, and the
  particle-effects bridge to `@test-cabinet/particle-runtime`.
- `src/audio/` — the Web Audio manager (load/decode/play, mute, the looping music bed).
- `src/main.ts` — wires input, the game loop, and rendering together.
- `assets/` — every produced sprite, animation, particle system, and sound, committed
  and loaded page-relative at runtime.
- `scripts/gen-assets/` — the one-time Node driver scripts that called the `draw` /
  `draw-sheet` / `particle-2d` / `sfx-synth` / `sfx-sample` / `music` CLIs to produce
  everything under `assets/`. Not part of the build; kept for provenance.
- `specs/` — the full game specification this build implements.
- `proof/` — the captured proof-of-implementation screenshots and clips.
