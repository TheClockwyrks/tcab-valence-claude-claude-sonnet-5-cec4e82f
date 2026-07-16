import { MAPS, getMap } from "./maps";
import { Simulation } from "./simulation";
import type { TowerId } from "./types";

export type Screen = "title" | "mapSelect" | "howTo" | "play" | "pauseMenu" | "victory" | "defeat";

export class App {
  screen: Screen = "title";
  menuIndex = 0;
  mapSelectIndex = 0;

  sim: Simulation | null = null;
  mapId: string | null = null;

  speedMultiplier: 1 | 2 | 3 = 1;
  inPlacePaused = false;
  muted = false;

  // build/inspector transient state
  heldTowerType: TowerId | null = null;
  hoveredShop: TowerId | null = null;
  selectedTowerId: number | null = null;
  pointer = { x: -1, y: -1 };

  pauseMenuIndex = 0;
  endMenuIndex = 0;

  startCampaign(mapId: string) {
    this.mapId = mapId;
    this.sim = new Simulation(getMap(mapId));
    this.screen = "play";
    this.speedMultiplier = 1;
    this.inPlacePaused = false;
    this.heldTowerType = null;
    this.selectedTowerId = null;
  }

  restartCampaign() {
    if (!this.mapId) return;
    this.startCampaign(this.mapId);
  }

  goToMenu() {
    this.screen = "title";
    this.sim = null;
    this.mapId = null;
    this.menuIndex = 0;
  }

  get maps() {
    return MAPS;
  }
}
