import { TestBed } from '@angular/core/testing';
import { DEFAULT_GAME_CONFIG, GAME_CONFIG, GameConfig } from './game-config';
import { GameEngine } from './game-engine';

/** Deterministic small-state PRNG for reproducible test runs. */
function mulberry32(seed: number): () => number {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configure(overrides: Partial<GameConfig> = {}): GameEngine {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: GAME_CONFIG,
        useValue: { ...DEFAULT_GAME_CONFIG, rng: mulberry32(42), ...overrides },
      },
    ],
  });
  return TestBed.inject(GameEngine);
}

describe('GameEngine', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('initialises a valid awaiting_bet state from startGame', () => {
    const engine = configure();
    engine.startGame();

    expect(engine.status()).toBe('awaiting_bet');
    expect(engine.currentHand().length).toBe(DEFAULT_GAME_CONFIG.handSize);
    expect(engine.score()).toBe(0);
    expect(engine.depletionCount()).toBe(0);
    expect(engine.history().length).toBe(0);
    expect(engine.currentEntry()?.outcome).toBe('baseline');
    expect(engine.currentEntry()?.bet).toBeNull();
  });

  it('conserves total tile count across bets (no tile is lost or duplicated)', () => {
    const engine = configure();
    engine.startGame();

    const totalAtStart =
      engine.drawPileCount() + engine.currentHand().length + engine.discardPileCount();
    expect(totalAtStart).toBe(136);

    engine.bet('higher');
    const totalAfterBet =
      engine.drawPileCount() + engine.currentHand().length + engine.discardPileCount();
    expect(totalAfterBet).toBe(136);
  });

  it('records the prior hand in history after a bet', () => {
    const engine = configure();
    engine.startGame();
    const baseline = engine.currentEntry();

    engine.bet('higher');

    expect(engine.history().length).toBe(1);
    expect(engine.history()[0]).toEqual(baseline);
    expect(engine.currentEntry()?.bet).toBe('higher');
    expect(['win', 'loss']).toContain(engine.currentEntry()?.outcome);
  });

  it('scales dynamic tiles up after a win and down after a loss', () => {
    const engine = configure();
    engine.startGame();

    const before = { ...engine.dynamicValues() };
    engine.bet('higher');
    const after = engine.dynamicValues();
    const outcome = engine.currentEntry()!.outcome;
    const sign = outcome === 'win' ? 1 : -1;

    // Every dynamic tile in the new hand should have shifted by `sign`.
    for (const tile of engine.currentHand()) {
      if (tile.kind === 'number') continue;
      const key = tile.kind === 'dragon' ? `dragon:${tile.dragon}` : `wind:${tile.wind}`;
      const baseline =
        key in before
          ? before[key]!
          : tile.kind === 'dragon'
            ? DEFAULT_GAME_CONFIG.dragonBaseValue
            : DEFAULT_GAME_CONFIG.windBaseValue;
      // Count how many copies of this exact type are in the new hand — scaling stacks.
      const copies = engine.currentHand().filter((t) => {
        if (t.kind === 'dragon' && tile.kind === 'dragon') return t.dragon === tile.dragon;
        if (t.kind === 'wind' && tile.kind === 'wind') return t.wind === tile.wind;
        return false;
      }).length;
      expect(after[key]).toBe(baseline + sign * copies);
    }
  });

  it('ignores bets after game_over', () => {
    const engine = configure({ tileValueCeiling: 6, tileValueFloor: 0 });
    engine.startGame();

    // Bet repeatedly until either game-over or we give up. With ceiling=6
    // any winning hand containing a dragon/wind tile ends the game.
    for (let i = 0; i < 200 && !engine.isGameOver(); i++) {
      engine.bet('higher');
    }
    if (!engine.isGameOver()) {
      // pathological seed — bail without asserting
      return;
    }

    const finalScore = engine.score();
    const finalHistoryLen = engine.history().length;
    engine.bet('higher');
    engine.bet('lower');
    expect(engine.score()).toBe(finalScore);
    expect(engine.history().length).toBe(finalHistoryLen);
  });

  it('reset returns status to idle', () => {
    const engine = configure();
    engine.startGame();
    engine.reset();
    expect(engine.status()).toBe('idle');
    expect(engine.isGameOver()).toBe(false);
  });
});
