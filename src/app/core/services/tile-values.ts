import { Tile, isDynamicTile, tileTypeKey } from '../models/tile.model';
import { GameConfig } from './game-config';

export type DynamicValues = Readonly<Record<string, number>>;

export function lookupValue(tile: Tile, values: DynamicValues, config: GameConfig): number {
  if (tile.kind === 'number') return tile.number;
  const key = tileTypeKey(tile);
  if (key in values) return values[key]!;
  return tile.kind === 'dragon' ? config.dragonBaseValue : config.windBaseValue;
}

export function sumTiles(
  tiles: readonly Tile[],
  values: DynamicValues,
  config: GameConfig,
): number {
  let sum = 0;
  for (const t of tiles) sum += lookupValue(t, values, config);
  return sum;
}

/**
 * Apply `delta` to every dynamic-tile instance in `hand`. Multiple copies of
 * the same tile type stack — two Red Dragons in a winning hand bump the value
 * by 2.
 */
export function scaleDynamicTiles(
  values: DynamicValues,
  hand: readonly Tile[],
  delta: number,
  config: GameConfig,
): DynamicValues {
  const next: Record<string, number> = { ...values };
  for (const tile of hand) {
    if (!isDynamicTile(tile)) continue;
    const key = tileTypeKey(tile);
    const current =
      key in next
        ? next[key]!
        : tile.kind === 'dragon'
          ? config.dragonBaseValue
          : config.windBaseValue;
    next[key] = current + delta;
  }
  return next;
}

export function anyExtreme(values: DynamicValues, config: GameConfig): boolean {
  for (const k of Object.keys(values)) {
    const v = values[k]!;
    if (v <= config.tileValueFloor || v >= config.tileValueCeiling) return true;
  }
  return false;
}
