export type Suit = 'bamboo' | 'circle' | 'character';
export type Dragon = 'red' | 'green' | 'white';
export type Wind = 'east' | 'south' | 'west' | 'north';

export interface NumberTile {
  readonly kind: 'number';
  readonly suit: Suit;
  readonly number: number;
}

export interface DragonTile {
  readonly kind: 'dragon';
  readonly dragon: Dragon;
}

export interface WindTile {
  readonly kind: 'wind';
  readonly wind: Wind;
}

export type Tile = NumberTile | DragonTile | WindTile;

export function isNumberTile(t: Tile): t is NumberTile {
  return t.kind === 'number';
}

export function isDynamicTile(t: Tile): t is DragonTile | WindTile {
  return t.kind === 'dragon' || t.kind === 'wind';
}

/**
 * Stable key per *tile type* (e.g. all 4 copies of Red Dragon share one key).
 * Dynamic scaling acts on the type, not the physical copy — that matches how
 * a player tracks the deck in their head.
 */
export function tileTypeKey(t: Tile): string {
  switch (t.kind) {
    case 'number':
      return `number:${t.suit}:${t.number}`;
    case 'dragon':
      return `dragon:${t.dragon}`;
    case 'wind':
      return `wind:${t.wind}`;
  }
}

export function tileLabel(t: Tile): string {
  switch (t.kind) {
    case 'number':
      return `${capitalize(t.suit)} ${t.number}`;
    case 'dragon':
      return `${capitalize(t.dragon)} Dragon`;
    case 'wind':
      return `${capitalize(t.wind)} Wind`;
  }
}

/** Unicode mahjong glyph for the tile — no image assets needed. */
export function tileGlyph(t: Tile): string {
  switch (t.kind) {
    case 'number':
      return numberGlyph(t.suit, t.number);
    case 'dragon':
      return DRAGON_GLYPH[t.dragon];
    case 'wind':
      return WIND_GLYPH[t.wind];
  }
}

const DRAGON_GLYPH: Record<Dragon, string> = {
  red: '\u{1F004}',
  green: '\u{1F005}',
  white: '\u{1F006}',
};

const WIND_GLYPH: Record<Wind, string> = {
  east: '\u{1F000}',
  south: '\u{1F001}',
  west: '\u{1F002}',
  north: '\u{1F003}',
};

function numberGlyph(suit: Suit, n: number): string {
  const base = suit === 'character' ? 0x1f007 : suit === 'bamboo' ? 0x1f010 : 0x1f019;
  return String.fromCodePoint(base + (n - 1));
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
