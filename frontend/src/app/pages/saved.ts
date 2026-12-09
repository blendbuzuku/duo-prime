import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { FavoritesService } from '../core/favorites.service';
import { TPipe } from '../core/i18n';
import { Icon } from '../shared/icon';
import { PropertyCardComponent } from '../shared/property-card';

@Component({
  selector: 'app-saved',
  imports: [RouterLink, TPipe, Icon, PropertyCardComponent],
  template: `
    <div class="container">
      <h1 class="h">{{ 'fav.title' | t }}</h1>
      @if (items().length) {
        <div class="grid">@for (p of items(); track p.id) { <app-property-card [p]="p" /> }</div>
      } @else {
        <div class="card panel empty">
          <app-icon name="heart" [size]="30" />
          <h3>{{ 'fav.empty' | t }}</h3>
          <p class="muted">{{ 'fav.emptySub' | t }}</p>
          <a class="btn btn-action" routerLink="/kerko">{{ 'nav.search' | t }}<span class="knob"><app-icon name="arrow" [size]="16" /></span></a>
        </div>
      }
    </div>
  `,
  styles: `
    .h { font-size: 30px; margin: 34px 0 22px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 18px; }
    .empty { display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; padding: 50px 20px; }
  `,
})
export class SavedPage {
  private fav = inject(FavoritesService);
  private api = inject(ApiService);
  private res = toSignal(toObservable(this.fav.all).pipe(
    switchMap((ids) => ids.length ? this.api.search({ ids: ids.join(','), pageSize: 100 }).pipe(map((r) => r.items), catchError(() => of([]))) : of([])),
  ), { initialValue: [] });
  // Keep the order the visitor saved them in, and hide any they un-saved.
  protected items = computed(() => {
    const ids = this.fav.all();
    return [...this.res()].filter((p) => ids.includes(p.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  });
}
