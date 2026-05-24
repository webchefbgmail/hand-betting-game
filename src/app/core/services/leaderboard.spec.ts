import { TestBed } from '@angular/core/testing';
import { Leaderboard } from './leaderboard';

describe('Leaderboard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('starts empty when storage is empty', () => {
    const lb = TestBed.inject(Leaderboard);
    expect(lb.entries().length).toBe(0);
  });

  it('submit appends to the entries signal', () => {
    const lb = TestBed.inject(Leaderboard);
    lb.submit('Alice', 10);
    expect(lb.entries().length).toBe(1);
    expect(lb.entries()[0]?.name).toBe('Alice');
    expect(lb.entries()[0]?.score).toBe(10);
  });

  it('persists submitted entries across instances (localStorage round-trip)', () => {
    const lb1 = TestBed.inject(Leaderboard);
    lb1.submit('Bob', 7);
    TestBed.resetTestingModule();
    const lb2 = TestBed.inject(Leaderboard);
    expect(lb2.entries().length).toBe(1);
    expect(lb2.entries()[0]?.name).toBe('Bob');
  });

  it('keeps only the top 5 by score', () => {
    const lb = TestBed.inject(Leaderboard);
    for (let i = 0; i < 8; i++) lb.submit(`P${i}`, i);
    expect(lb.entries().length).toBe(5);
    expect(lb.entries()[0]?.score).toBe(7);
    expect(lb.entries()[4]?.score).toBe(3);
  });

  it('falls back to "Player" when name is blank', () => {
    const lb = TestBed.inject(Leaderboard);
    lb.submit('   ', 3);
    expect(lb.entries()[0]?.name).toBe('Player');
  });
});
