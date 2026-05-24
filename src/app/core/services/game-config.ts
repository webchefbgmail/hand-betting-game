import { InjectionToken } from '@angular/core';

/**
 * Tunable rules for the game. Provided via DI so tests and future variants
 * (e.g. a "speed mode" with smaller hands or stricter tile bounds) can swap
 * the values without touching engine logic.
 */
export interface GameConfig {
  /** Number of tiles drawn per hand. */
  readonly handSize: number;
  /** How many times the draw pile may run out before the game ends. */
  readonly maxDepletions: number;
  /** Inclusive lower bound — when any dynamic tile value hits this, game ends. */
  readonly tileValueFloor: number;
  /** Inclusive upper bound — when any dynamic tile value hits this, game ends. */
  readonly tileValueCeiling: number;
  /** Starting value for each Dragon tile type. */
  readonly dragonBaseValue: number;
  /** Starting value for each Wind tile type. */
  readonly windBaseValue: number;
  /**
   * Random source used by the shuffler. Defaults to Math.random — tests
   * inject a seeded RNG for determinism.
   */
  readonly rng: () => number;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  handSize: 3,
  maxDepletions: 3,
  tileValueFloor: 0,
  tileValueCeiling: 10,
  dragonBaseValue: 5,
  windBaseValue: 5,
  rng: Math.random,
};

export const GAME_CONFIG = new InjectionToken<GameConfig>('GAME_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_GAME_CONFIG,
});
