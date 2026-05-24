import { Dragon, Suit, Tile, Wind } from '../models/tile.model';

const SUITS: Suit[] = ['bamboo', 'circle', 'character'];
const DRAGONS: Dragon[] = ['red', 'green', 'white'];
const WINDS: Wind[] = ['east', 'south', 'west', 'north'];

const COPIES_PER_TILE = 4;

/**
 * Build a fresh, *unshuffled* Mahjong deck containing only Number,
 * Dragon, and Wind tiles (no flowers/seasons). 136 tiles total.
 */
export function buildDeck(): Tile[] {
  const tiles: Tile[] = [];
  for (const suit of SUITS) {
    for (let n = 1; n <= 9; n++) {
      for (let c = 0; c < COPIES_PER_TILE; c++) {
        tiles.push({ kind: 'number', suit, number: n });
      }
    }
  }
  for (const dragon of DRAGONS) {
    for (let c = 0; c < COPIES_PER_TILE; c++) {
      tiles.push({ kind: 'dragon', dragon });
    }
  }
  for (const wind of WINDS) {
    for (let c = 0; c < COPIES_PER_TILE; c++) {
      tiles.push({ kind: 'wind', wind });
    }
  }
  return tiles;
}

/** Fisher–Yates shuffle. Returns a new array; does not mutate input. */
export function shuffle<T>(input: readonly T[], rng: () => number = Math.random): T[] {
  const out = input.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
