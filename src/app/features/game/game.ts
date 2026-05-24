import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { Tile } from '../../core/models/tile.model';
import { GAME_CONFIG } from '../../core/services/game-config';
import { GameEngine } from '../../core/services/game-engine';
import { Leaderboard } from '../../core/services/leaderboard';
import { TileView } from './components/tile/tile';

type FlashState = 'win' | 'loss' | null;

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [TileView],
  templateUrl: './game.html',
  styleUrl: './game.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Game {
  private readonly router = inject(Router);
  private readonly leaderboard = inject(Leaderboard);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly engine = inject(GameEngine);
  protected readonly config = inject(GAME_CONFIG);

  protected readonly playerName = signal('');
  protected readonly saved = signal(false);
  protected readonly flash = signal<FlashState>(null);

  protected readonly historyReversed = computed(() => [...this.engine.history()].reverse());

  protected readonly gameOverMessage = computed(() => {
    switch (this.engine.gameOverReason()) {
      case 'tile_extreme':
        return `A tile value reached ${this.config.tileValueFloor} or ${this.config.tileValueCeiling}.`;
      case 'reshuffles_exhausted':
        return `The draw pile ran out for the ${ordinal(this.config.maxDepletions)} time.`;
      default:
        return '';
    }
  });

  constructor() {
    this.engine.startGame();

    // Brief green/red flash after each bet — cleared via timer so the next
    // bet's flash can re-trigger the CSS animation.
    let flashTimer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const entry = this.engine.currentEntry();
      if (!entry || entry.outcome === 'baseline') return;
      this.flash.set(entry.outcome);
      if (flashTimer !== undefined) clearTimeout(flashTimer);
      flashTimer = setTimeout(() => this.flash.set(null), 700);
    });
    this.destroyRef.onDestroy(() => {
      if (flashTimer !== undefined) clearTimeout(flashTimer);
    });
  }

  protected tileValue(tile: Tile): number {
    return this.engine.valueOf(tile);
  }

  protected betHigher(): void {
    this.engine.bet('higher');
  }

  protected betLower(): void {
    this.engine.bet('lower');
  }

  protected exit(): void {
    this.engine.reset();
    this.router.navigateByUrl('/');
  }

  protected onNameInput(event: Event): void {
    this.playerName.set((event.target as HTMLInputElement).value);
  }

  protected saveScore(): void {
    if (this.saved()) return;
    this.leaderboard.submit(this.playerName(), this.engine.score());
    this.saved.set(true);
  }

  protected returnHome(): void {
    this.engine.reset();
    this.router.navigateByUrl('/');
  }
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]!);
}
