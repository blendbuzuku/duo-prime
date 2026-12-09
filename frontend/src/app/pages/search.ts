import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18n, TPipe } from '../core/i18n';
import { NumPipe } from '../core/format';
import { CITIES, ListingType, PROPERTY_TYPES, hasRooms, PropertyCard, PropertyQuery, PropertyType } from '../core/models';
import { Icon } from '../shared/icon';
import { SelectComponent, SelectOption } from '../shared/select';
import { PropertyCardComponent } from '../shared/property-card';
import { ListingMap } from '../shared/listing-map';

const NUM_KEYS = ['minPrice', 'maxPrice', 'minBedrooms', 'minArea'] as const;
const BOOL_KEYS = ['verifiedOnly', 'priceDropped', 'featured'] as const;

@Component({
  selector: 'app-search',
  imports: [SelectComponent, FormsModule, TPipe, NumPipe, Icon, PropertyCardComponent, ListingMap],
  template: `
    <div class="filters">
      <div class="fl">
        <div class="seg" role="group">
          @for (lt of listingTypes; track lt) {
            <button type="button" [class.on]="query().listingType === lt" (click)="set({ listingType: query().listingType === lt ? null : lt })">
              {{ (lt === 'Sale' ? 'nav.buy' : 'nav.rent') | t }}</button>
          }
        </div>
        <div class="searchbox">
          <app-icon name="search" [size]="16" />
          <input [ngModel]="query().q ?? ''" (keyup.enter)="set({ q: $any($event.target).value || null })"
                 (blur)="set({ q: $any($event.target).value || null })" [placeholder]="'search.wherePh' | t" />
        </div>
        <app-select variant="pill" [ngModel]="query().city ?? ''" (ngModelChange)="set({ city: $event || null })" [options]="cityOptions()" [ariaLabel]="'f.city' | t" />
        <app-select variant="pill" [ngModel]="query().propertyType ?? ''" (ngModelChange)="setType($event)" [options]="typeOptions()" [ariaLabel]="'search.type' | t" />
        <button class="chip" type="button" (click)="more.set(!more())" [class.on]="more() || activeExtra() > 0">
          <app-icon name="filter" [size]="15" />{{ 'f.filters' | t }}@if (activeExtra()) { ({{ activeExtra() }}) }
        </button>
        <div class="grow"></div>
        <app-select class="sort" variant="pill" [alignRight]="true" [ngModel]="query().sort ?? ''" (ngModelChange)="set({ sort: $event || null })" [options]="sortOptions()" [ariaLabel]="'res.sort' | t" />
      </div>
      @if (more()) {
        <div class="fl extra">
          <label class="field"><span class="label">{{ 'f.minPrice' | t }}</span>
            <input class="input" type="number" min="0" step="1000" [ngModel]="query().minPrice" (change)="set({ minPrice: num($any($event.target).value) })" /></label>
          <label class="field"><span class="label">{{ 'f.maxPrice' | t }}</span>
            <input class="input" type="number" min="0" step="1000" [ngModel]="query().maxPrice" (change)="set({ maxPrice: num($any($event.target).value) })" /></label>
          <label class="field"><span class="label">{{ 'f.minArea' | t }}</span>
            <input class="input" type="number" min="0" step="5" [ngModel]="query().minArea" (change)="set({ minArea: num($any($event.target).value) })" /></label>
          @if (showBeds()) {
          <div class="field beds"><span class="label">{{ 'f.beds' | t }}</span>
            <div class="seg">
              @for (b of [0, 1, 2, 3, 4]; track b) {
                <button type="button" [class.on]="(query().minBedrooms ?? 0) === b" (click)="set({ minBedrooms: b || null })">{{ b ? b + '+' : ('f.any' | t) }}</button>
              }
            </div>
          </div>
          }
          <label class="check"><input type="checkbox" [checked]="query().verifiedOnly" (change)="set({ verifiedOnly: $any($event.target).checked || null })" />{{ 'f.verified' | t }}</label>
          <label class="check"><input type="checkbox" [checked]="query().priceDropped" (change)="set({ priceDropped: $any($event.target).checked || null })" />{{ 'f.drops' | t }}</label>
          <button class="btn btn-sm btn-ghost" type="button" (click)="clear()">{{ 'f.clear' | t }}</button>
        </div>
      }
    </div>

    <div class="split" [class.show-map]="view() === 'map'">
      <section class="list">
        <div class="lhead">
          <div>
            <h1>{{ total() | num }} {{ 'res.homesFor' | t }} {{ (query().listingType === 'Rent' ? 'res.forRent' : query().listingType === 'Sale' ? 'res.forSale' : '') | t }}
              {{ 'res.in' | t }} {{ query().city || query().q || ('res.all' | t) }}</h1>
            @if (query().bounds) {
              <button class="chip on small" type="button" (click)="set({ bounds: null })"><app-icon name="close" [size]="13" />{{ 'map.clearArea' | t }}</button>
            }
          </div>
        </div>

        @if (error()) {
          <div class="err-box">{{ 'form.error' | t }} <button class="btn btn-sm" (click)="set({})">{{ 'common.retry' | t }}</button></div>
        }
        <div class="cards">
          @for (p of items(); track p.id) {
            <app-property-card [p]="p" layout="row" [highlight]="hovered() === p.id" (mouseenter)="hovered.set(p.id)" (mouseleave)="hovered.set(null)" />
          } @empty {
            @if (loading()) {
              @for (i of [1, 2, 3]; track i) { <div class="skeleton sk"></div> }
            } @else {
              <div class="empty card panel">
                <app-icon name="search" [size]="28" />
                <h3>{{ 'res.empty' | t }}</h3>
                <p class="muted">{{ 'res.emptySub' | t }}</p>
                <button class="btn btn-action no-knob" (click)="clear()">{{ 'f.clear' | t }}</button>
              </div>
            }
          }
        </div>
        @if (items().length < total()) {
          <button class="btn btn-block more" type="button" (click)="loadMore()" [disabled]="loading()">{{ loading() ? ('common.loading' | t) : ('res.more' | t) }}</button>
        }
      </section>

      <aside class="mapbox">
        <app-listing-map [items]="mapItems()" [hoveredId]="hovered()" (moved)="pendingBounds.set($event)" (hover)="hovered.set($event)" />
        @if (pendingBounds() && pendingBounds() !== query().bounds) {
          <button class="btn btn-action no-knob area-btn" type="button" (click)="set({ bounds: pendingBounds() })">
            <app-icon name="search" [size]="16" />{{ 'map.searchArea' | t }}</button>
        }
      </aside>
    </div>

    <button class="btn toggle" type="button" (click)="view.set(view() === 'map' ? 'list' : 'map')">
      <app-icon [name]="view() === 'map' ? 'list' : 'map'" [size]="16" />{{ (view() === 'map' ? 'map.list' : 'map.show') | t }}
    </button>
  `,
  styles: `
    .filters { position: sticky; top: 76px; z-index: 900; background: rgba(11,28,23,.92); backdrop-filter: blur(12px); border-bottom: 1px solid var(--line); padding: 12px 20px; }
    .fl { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .extra { margin-top: 12px; align-items: end; gap: 14px; }
    .extra .field { width: 140px; }
    .extra .field.beds { width: auto; }
    .extra .check { min-height: 40px; }
    .seg { display: inline-flex; border: 1px solid var(--line-strong); border-radius: 999px; padding: 3px; }
    .seg button { border: 0; background: none; padding: 7px 14px; border-radius: 999px; font-weight: 700; font-size: 13.5px; color: var(--text-2); cursor: pointer; }
    .seg button.on { background: var(--action); color: var(--action-ink); }
    .searchbox { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--line-strong); background: rgba(7,19,15,.55); width: 260px; color: var(--text-3); }
    .searchbox:focus-within { border-color: var(--action); }
    .searchbox input { border: 0; background: none; outline: none; flex: 1; color: var(--text); min-width: 0; }
    .sel { width: auto; min-height: 40px; border-radius: 999px; padding-top: 6px; padding-bottom: 6px; font-weight: 600; font-size: 13.5px; }
    .split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); height: calc(100vh - 76px - 65px); }
    .list { overflow-y: auto; padding: 20px 22px 40px; }
    .lhead { margin-bottom: 14px; }
    .lhead h1 { font-size: 20px; font-weight: 800; }
    .small { height: 30px; margin-top: 8px; font-size: 12.5px; }
    .cards { display: flex; flex-direction: column; gap: 14px; }
    .sk { height: 210px; }
    .empty { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 40px; }
    .more { margin-top: 16px; }
    .mapbox { position: relative; border-left: 1px solid var(--line); }
    .area-btn { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); z-index: 500; }
    .toggle { display: none; }
    @media (max-width: 980px) {
      .split { grid-template-columns: 1fr; height: auto; }
      .mapbox { display: none; height: calc(100vh - 140px); }
      .split.show-map .list { display: none; }
      .split.show-map .mapbox { display: block; }
      .searchbox { width: 100%; order: -1; }
      .toggle { display: inline-flex; position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 950;
        background: var(--text); color: var(--ink-900); border: 0; box-shadow: 0 10px 30px rgba(0,0,0,.5); }
    }
  `,
})
export class SearchPage {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  protected i18n = inject(I18n);
  private mapCmp = viewChild(ListingMap);

  protected listingTypes: ListingType[] = ['Sale', 'Rent'];
  protected types = PROPERTY_TYPES;
  /** Bedrooms only matter for apartments, houses and villas. */
  protected cityOptions = computed<SelectOption[]>(() => [
    { value: '', label: this.i18n.t('f.allCities') }, ...this.cities.map((c) => ({ value: c, label: c })),
  ]);
  protected typeOptions = computed<SelectOption[]>(() => [
    { value: '', label: this.i18n.t('search.any') }, ...this.types.map((t) => ({ value: t, label: this.i18n.t('type.' + t) })),
  ]);
  protected sortOptions = computed<SelectOption[]>(() =>
    this.sorts.map((s) => ({ value: s === 'recommended' ? '' : s, label: this.i18n.t('sort.' + s) })));
  protected showBeds = computed(() => { const t = this.query().propertyType; return !t || hasRooms(t); });
  setType(v: string) {
    const t = (v || null) as PropertyType | null;
    this.set({ propertyType: t, minBedrooms: t && !hasRooms(t) ? null : this.query().minBedrooms ?? null });
  }
  protected cities = CITIES;
  protected sorts = ['recommended', 'newest', 'price_asc', 'price_desc', 'ppm_asc', 'area_desc'];

  protected more = signal(false);
  protected view = signal<'list' | 'map'>(this.route.snapshot.queryParamMap.get('view') === 'map' ? 'map' : 'list');
  protected hovered = signal<number | null>(null);
  protected pendingBounds = signal<string | null>(null);
  protected loading = signal(true);
  protected error = signal(false);
  protected items = signal<PropertyCard[]>([]);
  protected total = signal(0);
  private page = 1;

  protected query = toSignal(this.route.queryParamMap.pipe(map((m) => {
    const q: PropertyQuery = {};
    const lt = m.get('listingType'); if (lt === 'Sale' || lt === 'Rent') q.listingType = lt;
    const pt = m.get('propertyType'); if (pt && (PROPERTY_TYPES as string[]).includes(pt)) q.propertyType = pt as PropertyType;
    for (const k of ['city', 'q', 'sort', 'bounds'] as const) { const v = m.get(k); if (v) q[k] = v; }
    for (const k of NUM_KEYS) { const v = Number(m.get(k)); if (m.get(k) && !isNaN(v)) q[k] = v; }
    for (const k of BOOL_KEYS) if (m.get(k) === 'true') q[k] = true;
    return q;
  })), { requireSync: true });

  protected activeExtra = computed(() => {
    const q = this.query();
    return [q.minPrice, q.maxPrice, q.minArea, q.minBedrooms, q.verifiedOnly, q.priceDropped].filter((v) => v != null && v !== false).length;
  });

  protected mapItems = toSignal(this.route.queryParamMap.pipe(
    switchMap(() => this.api.search({ ...this.query(), bounds: undefined, page: 1, pageSize: 200 }).pipe(catchError(() => of(null)))),
    map((r) => r?.items ?? []),
    tap(() => { if (!this.query().bounds) setTimeout(() => this.mapCmp()?.fitToItems()); }),
  ), { initialValue: [] });

  constructor() {
    this.route.queryParamMap.pipe(
      tap(() => { this.loading.set(true); this.error.set(false); this.page = 1; }),
      switchMap(() => this.api.search({ ...this.query(), page: 1, pageSize: 12 }).pipe(catchError(() => { this.error.set(true); return of(null); }))),
    ).subscribe((r) => {
      this.items.set(r?.items ?? []);
      this.total.set(r?.total ?? 0);
      this.loading.set(false);
    });
  }

  set(patch: Record<string, unknown>) {
    this.router.navigate([], { queryParams: patch, queryParamsHandling: 'merge', replaceUrl: true });
  }

  clear() { this.router.navigate([], { queryParams: { listingType: this.query().listingType ?? null }, replaceUrl: true }); }

  loadMore() {
    this.loading.set(true);
    this.page++;
    this.api.search({ ...this.query(), page: this.page, pageSize: 12 }).subscribe({
      next: (r) => { this.items.update((x) => [...x, ...r.items]); this.loading.set(false); },
      error: () => { this.loading.set(false); this.error.set(true); },
    });
  }

  num(v: string) { const n = Number(v); return v === '' || isNaN(n) ? null : n; }
}
