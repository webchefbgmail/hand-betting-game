import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Leaderboard } from '../../core/services/leaderboard';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Landing {
  private readonly leaderboard = inject(Leaderboard);
  protected readonly top = this.leaderboard.entries;
}
