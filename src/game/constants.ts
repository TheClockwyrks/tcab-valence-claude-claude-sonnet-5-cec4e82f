export const STAGE_W = 1280;
export const STAGE_H = 720;

export const STATUS_BAR_H = 56;
export const BOARD_X0 = 0;
export const BOARD_X1 = 1000;
export const BOARD_Y0 = STATUS_BAR_H;
export const BOARD_Y1 = STAGE_H;
export const PANEL_X0 = 1000;
export const PANEL_X1 = STAGE_W;
export const PANEL_Y0 = STATUS_BAR_H;
export const PANEL_Y1 = STAGE_H;

/** Fixed simulation tick rate (Hz), decoupled from render frame rate. */
export const TICK_HZ = 30;
export const TICK_MS = 1000 / TICK_HZ;
export const TICK_S = 1 / TICK_HZ;

export const TOWER_FOOTPRINT_R = 15;
export const PATH_CLEARANCE = 22;

export const TOTAL_ROUNDS = 20;
export const BUILD_PHASE_S = 15;

export const START_ENERGY = 500;
export const START_INTEGRITY = 100;

export const ROUND_CLEAR_BASE = 20;
export const ROUND_CLEAR_PER_ROUND = 5;
export const INTEREST_RATE = 0.05;
export const INTEREST_CAP = 50;
export const EARLY_SEND_PER_SEC = 1;

export const UPGRADE_II_MULT = 1.0;
export const UPGRADE_III_MULT = 1.7;
export const SELL_REFUND = 0.7;
