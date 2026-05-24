import { Tile } from '../models/tile.model';
import { DEFAULT_GAME_CONFIG, GameConfig } from './game-config';
import { anyExtreme, lookupValue, scaleDynamicTiles, sumTiles } from './tile-values';

const config: GameConfig = DEFAULT_GAME_CONFIG;

const numberTile = (n: number): Tile => ({ kind: 'number', suit: 'bamboo', number: n });
const dragonTile = (): Tile => ({ kind: 'dragon', dragon: 'red' });
const windTile = (): Tile => ({ kind: 'wind', wind: 'east' });

describe('tile-values', () => {
  describe('lookupValue', () => {
    it('returns face value for number tiles', () => {
      expect(lookupValue(numberTile(7), {}, config)).toBe(7);
    });

    it('returns dragon base when key not in values', () => {
      expect(lookupValue(dragonTile(), {}, config)).toBe(config.dragonBaseValue);
    });

    it('returns wind base when key not in values', () => {
      expect(lookupValue(windTile(), {}, config)).toBe(config.windBaseValue);
    });

    it('returns mapped value when key present', () => {
      expect(lookupValue(dragonTile(), { 'dragon:red': 8 }, config)).toBe(8);
    });
  });

  describe('sumTiles', () => {
    it('sums mixed tile values using current dynamic values', () => {
      const tiles: Tile[] = [numberTile(3), dragonTile(), numberTile(5)];
      // 3 + 5 (dragon base) + 5 = 13
      expect(sumTiles(tiles, {}, config)).toBe(13);
    });

    it('reflects updated dynamic values', () => {
      const tiles: Tile[] = [numberTile(3), dragonTile()];
      // 3 + 8
      expect(sumTiles(tiles, { 'dragon:red': 8 }, config)).toBe(11);
    });
  });

  describe('scaleDynamicTiles', () => {
    it('does not touch number-tile keys', () => {
      const hand: Tile[] = [numberTile(4), numberTile(9)];
      expect(scaleDynamicTiles({}, hand, +1, config)).toEqual({});
    });

    it('adds delta for each dynamic tile copy in the hand (stacks)', () => {
      const hand: Tile[] = [dragonTile(), dragonTile(), windTile()];
      const next = scaleDynamicTiles({}, hand, +1, config);
      expect(next['dragon:red']).toBe(config.dragonBaseValue + 2);
      expect(next['wind:east']).toBe(config.windBaseValue + 1);
    });

    it('supports negative delta (losing hand)', () => {
      const hand: Tile[] = [dragonTile()];
      const next = scaleDynamicTiles({ 'dragon:red': 7 }, hand, -1, config);
      expect(next['dragon:red']).toBe(6);
    });

    it('does not mutate the input values object', () => {
      const input = { 'dragon:red': 5 };
      scaleDynamicTiles(input, [dragonTile()], +1, config);
      expect(input['dragon:red']).toBe(5);
    });
  });

  describe('anyExtreme', () => {
    it('returns false when all values are inside the bounds', () => {
      expect(anyExtreme({ 'dragon:red': 4, 'wind:east': 6 }, config)).toBe(false);
    });

    it('returns true at the ceiling', () => {
      expect(anyExtreme({ 'dragon:red': config.tileValueCeiling }, config)).toBe(true);
    });

    it('returns true at the floor', () => {
      expect(anyExtreme({ 'dragon:red': config.tileValueFloor }, config)).toBe(true);
    });
  });
});
