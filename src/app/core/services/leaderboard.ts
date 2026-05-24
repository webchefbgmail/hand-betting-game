import { Injectable, signal } from '@angular/core';

export interface LeaderboardEntry {
  readonly name: string;
  readonly score: number;
  /** ISO timestamp at submission. */
  readonly date: string;
}

const STORAGE_KEY = 'pennyco.leaderboard.v1';
const TOP_N = 5;

@Injectable({ providedIn: 'root' })
export class Leaderboard {
  private readonly _entries = signal<readonly LeaderboardEntry[]>(this.load());

  readonly entries = this._entries.asReadonly();

  top(): readonly LeaderboardEntry[] {
    return this._entries().slice(0, TOP_N);
  }

  /**
   * Submit a score. Returns true if it made the top N (i.e., was saved).
   * Zero scores are accepted — interesting for the very first game where a
   * player may still want their attempt on the board.
   */
  submit(name: string, score: number): boolean {
    const trimmed = name.trim() || 'Player';
    const entry: LeaderboardEntry = {
      name: trimmed.slice(0, 20),
      score,
      date: new Date().toISOString(),
    };
    const next = [...this._entries(), entry]
      .sort((a, b) => b.score - a.score || a.date.localeCompare(b.date))
      .slice(0, TOP_N);
    const made = next.includes(entry);
    this._entries.set(next);
    this.save(next);
    return made;
  }

  clear(): void {
    this._entries.set([]);
    this.save([]);
  }

  private load(): LeaderboardEntry[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isEntry);
    } catch {
      return [];
    }
  }

  private save(entries: readonly LeaderboardEntry[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      /* quota or disabled storage — silently ignore */
    }
  }
}

function isEntry(x: unknown): x is LeaderboardEntry {
  return (
    typeof x === 'object' &&
    x !== null &&
    typeof (x as LeaderboardEntry).name === 'string' &&
    typeof (x as LeaderboardEntry).score === 'number' &&
    typeof (x as LeaderboardEntry).date === 'string'
  );
}
