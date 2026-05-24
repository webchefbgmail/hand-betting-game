import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Leaderboard } from '../../core/services/leaderboard';
import { Game } from './game';

describe('Game (save flow)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saveScore writes the current score into the leaderboard', async () => {
    await TestBed.configureTestingModule({
      imports: [Game],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(Game);
    fixture.detectChanges();

    const lb = TestBed.inject(Leaderboard);
    expect(lb.entries().length).toBe(0);

    const game = fixture.componentInstance as unknown as {
      playerName: { set(v: string): void };
      saveScore(): void;
    };
    game.playerName.set('IntegTester');
    game.saveScore();

    expect(lb.entries().length).toBe(1);
    expect(lb.entries()[0]?.name).toBe('IntegTester');
  });
});
