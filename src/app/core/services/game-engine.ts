import { Injectable, computed, inject, signal } from '@angular/core';
import { Tile } from '../models/tile.model';
import { buildDeck, shuffle } from './deck.factory';
import { GAME_CONFIG, GameConfig } from './game-config';
import { anyExtreme, DynamicValues, lookupValue, scaleDynamicTiles, sumTiles } from './tile-values';

export type Bet = 'higher' | 'lower';
export type HandOutcome = 'win' | 'loss' | 'baseline';
export type GameStatus = 'idle' | 'awaiting_bet' | 'game_over';
export type GameOverReason = 'tile_extreme' | 'reshuffles_exhausted';

export interface HandHistoryEntry {
  readonly hand: readonly Tile[];
  /** Total at the moment the hand was revealed — frozen, not live. */
  readonly total: number;
  /** Bet placed against the previous hand; null for the opening free reveal. */
  readonly bet: Bet | null;
  readonly outcome: HandOutcome;
}

/**
 * The full game state machine. The engine is signal-based and has no
 * dependency on the DOM — components subscribe to signals and call the
 * intent methods (`startGame`, `bet`, `reset`).
 *
 * State transitions:
 *   idle ──startGame()──▶ awaiting_bet ──bet()──▶ awaiting_bet ──bet()──▶ game_over
 *
 * Tunable rules (hand size, value bounds, base dragon/wind values, RNG)
 * live in {@link GAME_CONFIG} so they can be overridden via DI.
 */
@Injectable({ providedIn: 'root' })
export class GameEngine {
  private readonly config: GameConfig = inject(GAME_CONFIG);

  private readonly _drawPile = signal<readonly Tile[]>([]);
  private readonly _discardPile = signal<readonly Tile[]>([]);
  private readonly _currentHand = signal<readonly Tile[]>([]);
  private readonly _currentEntry = signal<HandHistoryEntry | null>(null);
  private readonly _history = signal<readonly HandHistoryEntry[]>([]);
  private readonly _dynamicValues = signal<DynamicValues>({});
  private readonly _score = signal(0);
  private readonly _depletionCount = signal(0);
  private readonly _status = signal<GameStatus>('idle');
  private readonly _gameOverReason = signal<GameOverReason | null>(null);

  readonly currentHand = this._currentHand.asReadonly();
  readonly currentEntry = this._currentEntry.asReadonly();
  readonly history = this._history.asReadonly();
  readonly dynamicValues = this._dynamicValues.asReadonly();
  readonly score = this._score.asReadonly();
  readonly depletionCount = this._depletionCount.asReadonly();
  readonly status = this._status.asReadonly();
  readonly gameOverReason = this._gameOverReason.asReadonly();

  readonly drawPileCount = computed(() => this._drawPile().length);
  readonly discardPileCount = computed(() => this._discardPile().length);
  readonly currentHandTotal = computed(() =>
    sumTiles(this._currentHand(), this._dynamicValues(), this.config),
  );
  readonly isGameOver = computed(() => this._status() === 'game_over');

  /** Live value lookup — components use this so dragons/winds shift in the UI. */
  valueOf(tile: Tile): number {
    return lookupValue(tile, this._dynamicValues(), this.config);
  }

  /**
   * Begin a new game. Safe to call from any state — wipes prior state and
   * reveals the opening (free) hand.
   */
  startGame(): void {
    this._drawPile.set(shuffle(buildDeck(), this.config.rng));
    this._discardPile.set([]);
    this._dynamicValues.set({});
    this._score.set(0);
    this._depletionCount.set(0);
    this._gameOverReason.set(null);
    this._history.set([]);
    this._currentHand.set([]);
    this._currentEntry.set(null);
    this._status.set('awaiting_bet');

    const hand = this.drawTiles(this.config.handSize);
    if (hand === null) return;
    const total = sumTiles(hand, this._dynamicValues(), this.config);
    this._currentHand.set(hand);
    this._currentEntry.set({ hand, total, bet: null, outcome: 'baseline' });
  }

  /**
   * Resolve a bet against the current hand. Steps:
   *   1. Draw a new hand of `config.handSize` tiles. If the draw pile would
   *      need to be reshuffled for the `config.maxDepletions`-th time, the
   *      game ends here and the bet is a no-op.
   *   2. Compare the new total to the current total using pre-scaling values.
   *      Ties count as losses (no third outcome).
   *   3. Apply ±1 scaling to every dynamic tile (Dragon/Wind) instance in the
   *      new hand. Multiple copies of the same tile type in one hand stack.
   *   4. Move the old hand to the discard pile and push its snapshot to history.
   *   5. End the game if scaling pushed any tile value to the floor or ceiling.
   */
  bet(direction: Bet): void {
    if (this._status() !== 'awaiting_bet') return;
    const oldEntry = this._currentEntry();
    if (oldEntry === null) return;

    const newHand = this.drawTiles(this.config.handSize);
    if (newHand === null) return; // reshuffle ran out; game over already set

    const oldTotal = oldEntry.total;
    const newTotal = sumTiles(newHand, this._dynamicValues(), this.config);

    const won =
      direction === 'higher' ? newTotal > oldTotal : newTotal < oldTotal;
    const outcome: HandOutcome = won ? 'win' : 'loss';
    if (won) this._score.update((s) => s + 1);

    const nextValues = scaleDynamicTiles(this._dynamicValues(), newHand, won ? 1 : -1, this.config);
    this._dynamicValues.set(nextValues);

    this._discardPile.update((d) => [...d, ...this._currentHand()]);
    this._history.update((h) => [...h, oldEntry]);
    this._currentHand.set(newHand);
    this._currentEntry.set({ hand: newHand, total: newTotal, bet: direction, outcome });

    if (anyExtreme(nextValues, this.config)) {
      this._status.set('game_over');
      this._gameOverReason.set('tile_extreme');
    }
  }

  /** Abandon any in-progress game; status returns to idle. */
  reset(): void {
    this._status.set('idle');
    this._gameOverReason.set(null);
  }

  /**
   * Draw `count` tiles atomically. Returns null when the game ends mid-draw
   * (the `maxDepletions`-th depletion of the draw pile); in that case no pile
   * state is mutated, so the prior current hand stays intact for the end screen.
   */
  private drawTiles(count: number): Tile[] | null {
    let pile = this._drawPile().slice();
    let discard = this._discardPile().slice();
    let depletion = this._depletionCount();
    const drawn: Tile[] = [];

    for (let i = 0; i < count; i++) {
      if (pile.length === 0) {
        depletion++;
        if (depletion >= this.config.maxDepletions) {
          this._depletionCount.set(depletion);
          this._status.set('game_over');
          this._gameOverReason.set('reshuffles_exhausted');
          return null;
        }
        pile = shuffle([...discard, ...buildDeck()], this.config.rng);
        discard = [];
      }
      drawn.push(pile.shift()!);
    }

    this._drawPile.set(pile);
    this._discardPile.set(discard);
    this._depletionCount.set(depletion);
    return drawn;
  }
}

