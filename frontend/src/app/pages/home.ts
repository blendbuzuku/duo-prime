import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18n, TPipe } from '../core/i18n';
import { EurPipe, NumPipe } from '../core/format';
import { ListingType, PROPERTY_TYPES, PropertyType } from '../core/models';
import { Icon } from '../shared/icon';
import { PropertyCardComponent } from '../shared/property-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, FormsModule, TPipe, EurPipe, NumPipe, Icon, PropertyCardComponent],
  template: `
    <section class="hero">
      <div class="rings" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="container inner">
        <span class="eyebrow">DUO PRIME · Kosovë</span>
        <h1>{{ 'hero.title1' | t }}<br />{{ 'hero.title2' | t }} <em>{{ 'hero.title3' | t }}</em></h1>
        <p class="sub">{{ 'hero.sub' | t }}</p>

        <form class="dock" (ngSubmit)="go()">
          <div class="tabs" role="tablist">
            @for (lt of listingTypes; track lt) {
              <button type="button" role="tab" [class.on]="listingType() === lt" [attr.aria-selected]="listingType() === lt"
                      (click)="listingType.set(lt)">{{ (lt === 'Sale' ? 'nav.buy' : 'nav.rent') | t }}</button>
            }
          </div>
          <div class="fields">
            <label class="f where">
              <span>{{ 'search.where' | t }}</span>
              <input name="q" [(ngModel)]="q" [placeholder]="'search.wherePh' | t" list="cityList" autocomplete="off" />
              <datalist id="cityList">@for (c of cities(); track c.city) { <option [value]="c.city"></option> }</datalist>
            </label>
            <label class="f">
              <span>{{ 'search.type' | t }}</span>
              <select name="type" [(ngModel)]="type">
                <option [ngValue]="''">{{ 'search.any' | t }}</option>
                @for (t of types; track t) { <option [ngValue]="t">{{ 'type.' + t | t }}</option> }
              </select>
            </label>
            <label class="f">
              <span>{{ 'search.maxPrice' | t }}</span>
              <select name="max" [(ngModel)]="maxPrice">
                <option [ngValue]="null">{{ 'search.noLimit' | t }}</option>
                @for (m of priceSteps(); track m) { <option [ngValue]="m">{{ m | eur }}</option> }
              </select>
            </label>
            <button class="btn btn-action btn-lg go" type="submit">
              <app-icon name="search" [size]="18" />{{ 'search.go' | t }}<span class="knob"><app-icon name="arrow" [size]="16" /></span>
            </button>
          </div>
        </form>

        <div class="quick">
          <a class="chip" routerLink="/kerko" [queryParams]="{ view: 'map' }"><app-icon name="map" [size]="15" />{{ 'quick.map' | t }}</a>
          <a class="chip" routerLink="/kerko" [queryParams]="{ listingType: 'Sale', city: 'Prishtina', maxPrice: 100000 }">{{ 'quick.under100' | t }}</a>
          <a class="chip" routerLink="/kerko" [queryParams]="{ listingType: 'Sale', city: 'Prizren', propertyType: 'House' }">{{ 'quick.houses' | t }}</a>
          <a class="chip" routerLink="/kerko" [queryParams]="{ listingType: 'Rent', city: 'Prishtina' }">{{ 'quick.rent' | t }}</a>
          <a class="chip" routerLink="/kerko" [queryParams]="{ priceDropped: true }"><app-icon name="down" [size]="15" />{{ 'quick.drops' | t }}</a>
        </div>
      </div>
    </section>

    @if (stats(); as s) {
      <div class="container">
        <div class="stats card">
          <div><b>{{ s.activeListings | num }}</b><span>{{ 'stats.listings' | t }}</span></div>
          <div><b>{{ s.verifiedPercent }}%</b><span>{{ 'stats.verified' | t }}</span></div>
          @if (s.avgPricePerM2) { <div><b>{{ s.avgPricePerM2 | eur }}</b><span>{{ 'stats.avg' | t }} {{ s.topCity }}</span></div> }
          <div><b>{{ s.newThisWeek }}</b><span>{{ 'stats.new' | t }}</span></div>
          <div><b class="zero">€0</b><span>{{ 'stats.fees' | t }}</span></div>
        </div>
      </div>
    }

    <section class="container section">
      <div class="section-head">
        <div><span class="eyebrow">{{ 'home.featuredSub' | t }}</span><h2>{{ 'home.featured' | t }}</h2></div>
        <a class="btn btn-sm" routerLink="/kerko" [queryParams]="{ featured: true }">{{ 'home.seeAll' | t }} <app-icon name="arrow" [size]="15" /></a>
      </div>
      <div class="grid">
        @for (p of featured(); track p.id) { <app-property-card [p]="p" /> }
        @empty { @for (i of [1, 2, 3, 4]; track i) { <div class="skeleton sk"></div> } }
      </div>
    </section>

    <section class="container section">
      <div class="section-head"><h2>{{ 'why.title' | t }}</h2></div>
      <div class="why">
        <div class="card w"><span class="ic"><app-icon name="shield" [size]="22" /></span><h3>{{ 'why.v.t' | t }}</h3><p class="muted">{{ 'why.v.d' | t }}</p></div>
        <div class="card w"><span class="ic"><app-icon name="sparkle" [size]="22" /></span><h3>{{ 'why.f.t' | t }}</h3><p class="muted">{{ 'why.f.d' | t }}</p></div>
        <div class="card w"><span class="ic"><app-icon name="map" [size]="22" /></span><h3>{{ 'why.m.t' | t }}</h3><p class="muted">{{ 'why.m.d' | t }}</p></div>
        <div class="card w"><span class="ic wa"><app-icon name="wa" [size]="22" /></span><h3>{{ 'why.w.t' | t }}</h3><p class="muted">{{ 'why.w.d' | t }}</p></div>
      </div>
    </section>

    @if (cities().length) {
      <section class="container section">
        <div class="section-head"><h2>{{ 'home.cities' | t }}</h2></div>
        <div class="cities">
          @for (c of cities(); track c.city; let i = $index) {
            <a class="city" [routerLink]="['/kerko']" [queryParams]="{ city: c.city, listingType: 'Sale' }" [style.--i]="i">
              <span class="cname">{{ c.city }}</span>
              <span class="cmeta">{{ c.count }} {{ 'home.homes' | t }} · {{ c.avgPricePerM2 | eur }}/m²</span>
              <span class="carrow"><app-icon name="arrow" [size]="16" /></span>
            </a>
          }
        </div>
      </section>
    }

    <section class="container section">
      <div class="section-head">
        <div><span class="eyebrow">{{ 'home.latestSub' | t }}</span><h2>{{ 'home.latest' | t }}</h2></div>
        <a class="btn btn-sm" routerLink="/kerko" [queryParams]="{ sort: 'newest' }">{{ 'home.seeAll' | t }} <app-icon name="arrow" [size]="15" /></a>
      </div>
      <div class="grid">@for (p of latest(); track p.id) { <app-property-card [p]="p" /> }</div>
    </section>

    <section class="container section">
      <div class="cta">
        <div class="grow">
          <h2>{{ 'cta.title' | t }}</h2>
          <p>{{ 'cta.sub' | t }}</p>
        </div>
        <a class="btn btn-action btn-lg" routerLink="/kontakt">{{ 'cta.btn' | t }}<span class="knob"><app-icon name="arrow" [size]="16" /></span></a>
      </div>
    </section>
  `,
  styles: `
    .hero { position: relative; overflow: hidden; padding: 84px 0 70px; }
    .rings { position: absolute; right: -180px; top: -160px; width: 760px; height: 760px; pointer-events: none; }
    .rings i { position: absolute; inset: 0; border-radius: 50%; border: 1px solid rgba(255,178,30,.18); }
    .rings i:nth-child(2) { inset: 90px; border-color: rgba(96,165,250,.2); }
    .rings i:nth-child(3) { inset: 180px; background: radial-gradient(circle, rgba(255,178,30,.18), transparent 65%); border-color: rgba(255,178,30,.28); }
    .inner { position: relative; }
    h1 { font-size: clamp(38px, 6.2vw, 74px); font-weight: 800; letter-spacing: -.045em; margin: 14px 0 18px; }
    h1 em { font-style: normal; background: linear-gradient(90deg, var(--action), var(--action-2)); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .sub { font-size: 18px; color: var(--text-2); max-width: 560px; }
    .dock { margin-top: 34px; max-width: 900px; padding: 10px; border-radius: 26px; background: rgba(5,15,36,.72);
      border: 1px solid var(--line-strong); box-shadow: var(--shadow), inset 0 1px 0 rgba(255,255,255,.06); backdrop-filter: blur(12px); }
    .tabs { display: flex; gap: 4px; padding: 4px 4px 10px; }
    .tabs button { border: 0; background: none; padding: 8px 16px; border-radius: 999px; font-weight: 700; color: var(--text-2); cursor: pointer; }
    .tabs button.on { background: var(--text); color: var(--navy-900); }
    .fields { display: flex; gap: 8px; align-items: stretch; }
    .f { display: flex; flex-direction: column; justify-content: center; gap: 2px; padding: 8px 16px; border-radius: 18px; background: rgba(255,255,255,.05);
      border: 1px solid transparent; min-width: 150px; cursor: text; }
    .f:focus-within { border-color: var(--action); }
    .f.where { flex: 1; }
    .f span { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--text-3); }
    .f input, .f select { border: 0; background: none; outline: none; font-size: 15.5px; font-weight: 600; padding: 0; color: var(--text); }
    .f select option { background: var(--navy-850); }
    .go { border-radius: 18px; }
    .quick { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 18px; }
    .stats { display: flex; justify-content: space-between; gap: 20px; padding: 22px 28px; flex-wrap: wrap; }
    .stats div { display: flex; flex-direction: column; }
    .stats b { font-size: 26px; font-weight: 800; letter-spacing: -.03em; }
    .stats .zero { color: var(--action); }
    .stats span { color: var(--text-2); font-size: 13.5px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
    .sk { height: 360px; }
    .why { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
    .w { padding: 22px; display: flex; flex-direction: column; gap: 8px; }
    .w h3 { font-size: 17px; }
    .w p { font-size: 14px; }
    .ic { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; margin-bottom: 6px;
      background: rgba(255,178,30,.12); color: var(--action); border: 1px solid rgba(255,178,30,.3); }
    .ic.wa { background: rgba(37,211,102,.12); color: var(--wa); border-color: rgba(37,211,102,.3); }
    .cities { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
    .city { position: relative; display: flex; flex-direction: column; justify-content: end; gap: 2px; height: 150px; padding: 18px; border-radius: var(--radius);
      border: 1px solid var(--line); overflow: hidden; transition: transform .2s, border-color .2s;
      background: radial-gradient(160px 120px at 85% 15%, hsl(calc(210 + var(--i) * 18) 80% 55% / .45), transparent 70%), linear-gradient(160deg, var(--navy-700), var(--navy-850)); }
    .city:hover { transform: translateY(-3px); border-color: var(--action); }
    .cname { font-size: 21px; font-weight: 800; }
    .cmeta { font-size: 12.5px; color: var(--text-2); }
    .carrow { position: absolute; top: 14px; right: 14px; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.08); }
    .city:hover .carrow { background: var(--action); color: var(--action-ink); }
    .cta { display: flex; align-items: center; gap: 30px; padding: 40px 44px; border-radius: 28px; overflow: hidden; position: relative;
      background: radial-gradient(500px 220px at 100% 0%, rgba(255,178,30,.25), transparent 70%), linear-gradient(135deg, var(--navy-700), var(--navy-850));
      border: 1px solid rgba(255,178,30,.3); }
    .cta h2 { font-size: clamp(22px, 3vw, 30px); }
    .cta p { color: var(--text-2); margin-top: 8px; max-width: 620px; }
    @media (max-width: 1100px) { .grid, .why { grid-template-columns: repeat(2, 1fr); } .cities { grid-template-columns: repeat(3, 1fr); } }
    @media (max-width: 720px) {
      .hero { padding: 44px 0 40px; }
      .fields { flex-direction: column; }
      .grid, .why { grid-template-columns: 1fr; }
      .cities { grid-template-columns: 1fr 1fr; }
      .cta { flex-direction: column; align-items: flex-start; padding: 28px; }
      .stats { padding: 18px; }
    }
  `,
})
export class HomePage {
  private api = inject(ApiService);
  private router = inject(Router);
  protected i18n = inject(I18n);
  protected listingTypes: ListingType[] = ['Sale', 'Rent'];
  protected types = PROPERTY_TYPES;
  protected listingType = signal<ListingType>('Sale');
  protected q = '';
  protected type: PropertyType | '' = '';
  protected maxPrice: number | null = null;

  protected priceSteps = computed(() =>
    this.listingType() === 'Sale' ? [50000, 75000, 100000, 150000, 200000, 300000, 500000] : [200, 300, 400, 500, 750, 1000, 1500]);

  protected stats = toSignal(this.api.stats().pipe(catchError(() => of(null))));
  protected cities = toSignal(this.api.cities('Sale').pipe(catchError(() => of([]))), { initialValue: [] });
  private featuredRes = toSignal(this.api.search({ featured: true, pageSize: 4 }).pipe(catchError(() => of(null))));
  private latestRes = toSignal(this.api.search({ sort: 'newest', pageSize: 4 }).pipe(catchError(() => of(null))));
  protected featured = computed(() => this.featuredRes()?.items ?? []);
  protected latest = computed(() => this.latestRes()?.items ?? []);

  go() {
    const text = this.q.trim();
    const city = this.cities().find((c) => c.city.toLowerCase() === text.toLowerCase())?.city;
    this.router.navigate(['/kerko'], {
      queryParams: {
        listingType: this.listingType(),
        city: city || null,
        q: city ? null : text || null,
        propertyType: this.type || null,
        maxPrice: this.maxPrice,
      },
    });
  }
}
