import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Tile, isDynamicTile, tileGlyph, tileLabel } from '../../../../core/models/tile.model';

export type TileSize = 'normal' | 'small';

@Component({
  selector: 'app-tile',
  standalone: true,
  templateUrl: './tile.html',
  styleUrl: './tile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TileView {
  readonly tile = input.required<Tile>();
  /** Value to display on the tile. Null hides the badge — useful in history. */
  readonly value = input<number | null>(null);
  readonly size = input<TileSize>('normal');

  protected readonly glyph = computed(() => tileGlyph(this.tile()));
  protected readonly label = computed(() => tileLabel(this.tile()));
  protected readonly isDynamic = computed(() => isDynamicTile(this.tile()));
  protected readonly displayValue = computed(() => this.value());
}
