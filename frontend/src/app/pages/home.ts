import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, map, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18n, TPipe } from '../core/i18n';
import { EurPipe, NumPipe, formatEur } from '../core/format';
import { ListingType, PROPERTY_TYPES, PropertyType, TYPE_IMAGES, TypeCount } from '../core/models';
import { Icon } from '../shared/icon';
import { SelectComponent, SelectOption } from '../shared/select';
import { PropertyCardComponent } from '../shared/property-card';
import { CityMap } from '../shared/city-map';
import { MeetOwner } from '../shared/meet-owner';

@Component({
  selector: 'app-home',
  imports: [MeetOwner, SelectComponent, RouterLink, FormsModule, TPipe, EurPipe, NumPipe, Icon, PropertyCardComponent, CityMap],
  template: `
    <!-- HERO -->
    <section class="hero">
      <div class="container center reveal">
        <span class="caps kicker">{{ 'hero.kicker' | t }}</span>
        <h1>{{ 'hero.l1' | t }}<br /><em>{{ 'hero.l2' | t }}</em></h1>

        <form class="dock" (ngSubmit)="go()">
          <div class="seg-pill">
            @for (lt of listingTypes; track lt) {
              <button type="button" [class.on]="listingType() === lt" (click)="listingType.set(lt)">{{ (lt === 'Sale' ? 'nav.buy' : 'nav.rent') | t }}</button>
            }
          </div>
          <div class="fields">
            <label class="f where">
              <span>{{ 'search.where' | t }}</span>
              <input name="q" [(ngModel)]="q" [placeholder]="'search.wherePh' | t" list="cityList" autocomplete="off" />
              <datalist id="cityList">@for (c of saleCities(); track c.city) { <option [value]="c.city"></option> }</datalist>
            </label>
            <div class="f">
              <span>{{ 'search.type' | t }}</span>
              <app-select class="block" variant="bare" name="type" [(ngModel)]="type" [options]="typeOptions()" [ariaLabel]="'search.type' | t" />
            </div>
            <div class="f">
              <span>{{ 'search.maxPrice' | t }}</span>
              <app-select class="block" variant="bare" name="max" [(ngModel)]="maxPrice" [options]="priceOptions()" [ariaLabel]="'search.maxPrice' | t" />
            </div>
            <button class="btn btn-action btn-lg go" type="submit">{{ 'search.go' | t }}<span class="knob"><app-icon name="search" [size]="16" /></span></button>
          </div>
        </form>

        <div class="quick">
          <a routerLink="/kerko" [queryParams]="{ view: 'map' }"><app-icon name="map" [size]="14" />{{ 'quick.map' | t }}</a>
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Sale', city: 'Prishtina', maxPrice: 100000 }">{{ 'quick.under100' | t }}</a>
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Rent', city: 'Prishtina' }">{{ 'quick.rent' | t }}</a>
          <a routerLink="/kerko" [queryParams]="{ priceDropped: true }"><app-icon name="down" [size]="14" />{{ 'quick.drops' | t }}</a>
        </div>
      </div>

      <!-- Staggered photo collage -->
      @if (collage().length) {
        <div class="collage" aria-hidden="true">
          @for (p of collage(); track p.id; let i = $index) {
            <a class="ci" [routerLink]="['/prona', p.slug]" tabindex="-1" [style.--d]="i">
              <img [src]="p.coverImage" alt="" />
              <span class="cl caps">{{ p.city }} · {{ p.price | eur }}</span>
            </a>
          }
        </div>
      }
    </section>

    <!-- STATS -->
    @if (stats(); as s) {
      <div class="container stats">
        <div><b>{{ s.activeListings | num }}</b><span class="caps">{{ 'stats.listings' | t }}</span></div>
        <div><b>{{ s.verifiedPercent }}%</b><span class="caps">{{ 'stats.verified' | t }}</span></div>
        @if (s.avgPricePerM2) { <div><b>{{ s.avgPricePerM2 | eur }}</b><span class="caps">{{ 'stats.avg' | t }} {{ s.topCity }}</span></div> }
        <div><b>{{ s.newThisWeek }}</b><span class="caps">{{ 'stats.new' | t }}</span></div>
        <div><b class="amber">€0</b><span class="caps">{{ 'stats.fees' | t }}</span></div>
      </div>
    }

    <!-- BROWSE BY TYPE -->
    <section class="container sec types">
      <div class="shead">
        <div>
          <h2>{{ 'types.title' | t }}</h2>
          <p class="muted tsub">{{ 'types.sub' | t }}</p>
        </div>
        <div class="seg-pill">
          @for (lt of listingTypes; track lt) {
            <button type="button" [class.on]="tileType() === lt" (click)="tileType.set(lt)">{{ (lt === 'Sale' ? 'nav.buy' : 'nav.rent') | t }}</button>
          }
        </div>
      </div>
      <div class="tiles">
        @for (tile of tiles(); track tile.type) {
          <a class="tile" [class.empty]="!tile.count" [routerLink]="['/kerko']" [queryParams]="{ listingType: tileType(), propertyType: tile.type }">
            <img [src]="tile.img" alt="" loading="lazy" />
            <span class="shade"></span>
            <span class="tbody">
              <span class="caps tcount">{{ tile.count }} {{ 'types.count' | t }}</span>
              <span class="tname">{{ 'tp.' + tile.type | t }}</span>
              @if (tile.count) { <span class="tfrom">{{ 'card.from' | t }} {{ tile.minPrice | eur }}@if (tileType() === 'Rent') { {{ 'card.month' | t }} }</span> }
            </span>
            <span class="tgo"><app-icon name="arrow" [size]="16" /></span>
          </a>
        }
      </div>
    </section>

    <!-- FEATURED CAROUSEL -->
    <section class="band">
      <div class="container">
        <div class="shead">
          <h2>{{ 'home.featTitle' | t }}</h2>
          <div class="seg-pill">
            @for (lt of listingTypes; track lt) {
              <button type="button" [class.on]="featType() === lt" (click)="featType.set(lt)">{{ (lt === 'Sale' ? 'nav.buy' : 'nav.rent') | t }}</button>
            }
          </div>
          <div class="grow"></div>
          <a class="link-u" routerLink="/kerko" [queryParams]="{ listingType: featType() }">{{ 'home.seeAll' | t }}</a>
        </div>
        <div class="track" #track (scroll)="onScroll()">
          @for (p of featured(); track p.id) { <app-property-card class="slide" [p]="p" /> }
          @empty { @for (i of [1, 2, 3]; track i) { <div class="slide skeleton sk"></div> } }
        </div>
        <div class="ctrl">
          <div class="bar"><i [style.width.%]="progress()"></i></div>
          <button class="round" type="button" (click)="slide(-1)" [disabled]="progress() <= firstStep()" aria-label="Previous"><app-icon name="chevL" /></button>
          <button class="round" type="button" (click)="slide(1)" [disabled]="progress() >= 99.5" aria-label="Next"><app-icon name="chevR" /></button>
        </div>
      </div>
    </section>

    <!-- WHY US (light ivory section for rhythm) -->
    <section class="container sec light">
      <div class="shead">
        <h2>{{ 'home.whyTitle' | t }}</h2>
        <a class="btn btn-outline btn-sm" routerLink="/kontakt">{{ 'home.learnMore' | t }}</a>
      </div>
      <div class="why">
        <div class="whyimg">
          @if (collage()[1]; as p) { <img [src]="p.coverImage" alt="" /> }
          <div class="badge-float"><b>{{ stats()?.verifiedPercent ?? 100 }}%</b><span class="caps">{{ 'stats.verified' | t }}</span></div>
        </div>
        <div class="whygrid">
          @for (w of whyItems; track w.n) {
            <div class="wi">
              <span class="ring-icon"><app-icon [name]="w.icon" [size]="20" /></span>
              <div>
                <h3 class="serif">{{ 'why.' + w.n + '.t' | t }}</h3>
                <p class="muted">{{ 'why.' + w.n + '.d' | t }}</p>
              </div>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- MEET THE OWNER -->
    <section class="container sec owner"><app-meet-owner [contact]="contact()" /></section>

    <!-- REGIONS -->
    <section class="band regions">
      <div class="container rgrid">
        <div class="rmap"><app-city-map [cities]="regionCities()" [listingType]="regionType()" /></div>
        <div class="rcard">
          <h2>{{ 'reg.title' | t }}</h2>
          <p class="muted">{{ 'reg.sub' | t }}</p>
          <div class="seg-pill">
            @for (lt of listingTypes; track lt) {
              <button type="button" [class.on]="regionType() === lt" (click)="regionType.set(lt)">{{ (lt === 'Sale' ? 'nav.buy' : 'nav.rent') | t }}</button>
            }
          </div>
          <ul>
            @for (c of regionCities(); track c.city) {
              <li><a [routerLink]="['/kerko']" [queryParams]="{ city: c.city, listingType: regionType() }">
                <span class="serif cname">{{ c.city }}</span>
                <span class="caps">{{ c.count }} {{ 'reg.homes' | t }} · {{ c.avgPricePerM2 | eur }}/m²</span>
                <app-icon name="arrow" [size]="16" />
              </a></li>
            }
          </ul>
        </div>
      </div>
    </section>

    <!-- SELL WITH US -->
    <section class="container sec sell">
      <div class="simg">@if (collage()[2]; as p) { <img [src]="p.coverImage" alt="" /> }</div>
      <div class="stext">
        <span class="caps amber">{{ 'sell.kicker' | t }}</span>
        <h2>{{ 'sell.title' | t }}</h2>
        <p>{{ 'sell.p1' | t }}</p>
        <p>{{ 'sell.p2' | t }}</p>
        <a class="btn btn-action btn-lg" routerLink="/kontakt">{{ 'sell.btn' | t }}<span class="knob"><app-icon name="arrow" [size]="16" /></span></a>
      </div>
    </section>
  `,
  styles: `
    .hero { padding: 76px 0 0; overflow: hidden; }
    .center { text-align: center; display: flex; flex-direction: column; align-items: center; }
    .kicker { color: var(--gold); }
    h1 { font-size: clamp(42px, 6.4vw, 86px); line-height: 1.02; margin: 18px 0 34px; }
    h1 em { font-style: italic; color: var(--gold); }
    .hero > .container { position: relative; z-index: 5; }
    .dock { position: relative; z-index: 20; width: min(940px, 100%); padding: 14px; border-radius: 30px; background: rgba(7,19,15,.7); border: 1px solid var(--line-strong);
      box-shadow: 0 30px 70px rgba(0,0,0,.45); display: flex; flex-direction: column; align-items: center; gap: 12px; backdrop-filter: blur(10px); }
    .fields { display: flex; gap: 8px; width: 100%; }
    .f { display: flex; flex-direction: column; justify-content: center; gap: 2px; padding: 9px 18px; border-radius: 20px; background: rgba(255,255,255,.05);
      border: 1px solid transparent; min-width: 160px; text-align: left; cursor: text; }
    .f:focus-within { border-color: var(--action); }
    .f.where { flex: 1; }
    .f span { font-size: 10.5px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: var(--text-3); }
    .f input, .f select { border: 0; background: none; outline: none; font-size: 15.5px; font-weight: 600; padding: 0; color: var(--text); }
    .f select option { background: var(--ink-850); }
    .go { border-radius: 20px; }
    .quick { display: flex; gap: 22px; flex-wrap: wrap; justify-content: center; margin-top: 22px; }
    .quick a { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--text-2); border-bottom: 1px solid var(--line-strong); padding-bottom: 3px; }
    .quick a:hover { color: var(--gold); border-color: var(--action); }
    .collage { display: flex; gap: 14px; align-items: flex-start; margin-top: 64px; padding: 0 0 70px; width: max(100%, 1500px); margin-left: 50%; transform: translateX(-50%); }
    .ci { position: relative; flex: 1; overflow: hidden; animation: rise 1s cubic-bezier(.2,.7,.2,1) both; animation-delay: calc(var(--d) * 90ms); }
    .ci:nth-child(odd) { height: 300px; margin-top: 60px; }
    .ci:nth-child(even) { height: 380px; }
    .ci:nth-child(3n) { height: 250px; margin-top: 120px; }
    .ci img { width: 100%; height: 100%; object-fit: cover; transition: transform 1s cubic-bezier(.2,.7,.2,1), filter .4s; filter: saturate(.9); }
    .ci:hover img { transform: scale(1.06); filter: none; }
    .cl { position: absolute; left: 12px; bottom: 12px; padding: 6px 10px; border-radius: 999px; background: rgba(7,19,15,.75); color: var(--ivory); font-size: 10px; opacity: 0; transition: opacity .3s; }
    .ci:hover .cl { opacity: 1; }
    .stats { display: flex; justify-content: space-between; gap: 20px; flex-wrap: wrap; padding: 30px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .stats div { display: flex; flex-direction: column; gap: 4px; }
    .stats b { font-family: var(--serif); font-weight: 300; font-size: 40px; color: var(--ivory); line-height: 1; }
    .amber { color: var(--gold) !important; }
    .band { background: var(--ink-950); padding: 80px 0; margin-top: 90px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .sec { margin-top: 100px; }
    .shead { display: flex; align-items: center; gap: 26px; margin-bottom: 34px; flex-wrap: wrap; }
    .shead h2 { font-size: clamp(30px, 3.8vw, 46px); }
    .track { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 48px) / 3); gap: 24px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding-bottom: 6px; }
    .track::-webkit-scrollbar { display: none; }
    .slide { scroll-snap-align: start; }
    .sk { height: 470px; }
    .ctrl { display: flex; align-items: center; gap: 12px; margin-top: 34px; }
    .bar { flex: 1; height: 2px; background: var(--line-strong); margin-right: 30px; }
    .bar i { display: block; height: 100%; background: var(--ivory); transition: width .3s; }
    .light { background: var(--ivory); box-shadow: 0 0 0 100vmax var(--ivory); clip-path: inset(0 -100vmax); padding: 90px 0; margin-top: 0; color: var(--ink-900); }
    .light h2, .light .wi h3 { color: var(--ink-900); }
    .light .muted { color: #56665c; }
    .light .btn-outline { color: var(--ink-900); border-color: rgba(10,26,21,.35); }
    .light .btn-outline:hover { background: var(--ink-900); color: var(--ivory); }
    .light .ring-icon { color: var(--action); }
    .tsub { margin-top: 10px; }
    .tiles { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 260px; gap: 16px; }
    .tile { position: relative; overflow: hidden; border-radius: 4px; background: var(--ink-800); display: block; }
    .tile:first-child, .tile:last-child { grid-column: span 2; }
    .tile img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .6s ease; }
    .tile:hover img { transform: scale(1.06); }
    .shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(7,19,15,0) 25%, rgba(7,19,15,.55) 55%, rgba(7,19,15,.94)); }
    .tbody { position: absolute; left: 22px; right: 70px; bottom: 20px; display: flex; flex-direction: column; gap: 4px; }
    .tcount { color: var(--gold); }
    .tname { font-family: var(--serif); font-size: 30px; line-height: 1.1; color: var(--ivory); }
    .tfrom { font-size: 13.5px; color: var(--text-2); }
    .tgo { position: absolute; right: 20px; bottom: 22px; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center;
      background: var(--action); color: #fff; transition: transform .25s; }
    .tile:hover .tgo { transform: translateX(4px); }
    .tile.empty { opacity: .55; }
    .why { display: grid; grid-template-columns: 0.9fr 1.4fr; gap: 60px; align-items: start; }
    .whyimg { position: relative; aspect-ratio: 4/5; overflow: hidden; background: var(--ink-800); }
    .whyimg img { width: 100%; height: 100%; object-fit: cover; }
    .badge-float { position: absolute; right: 18px; bottom: 18px; background: var(--ivory); color: var(--ink-900); padding: 16px 20px; display: flex; flex-direction: column; }
    .badge-float b { font-family: var(--serif); font-weight: 400; font-size: 36px; line-height: 1; }
    .badge-float .caps { color: var(--ink-700); }
    .whygrid { display: grid; grid-template-columns: 1fr 1fr; gap: 46px 40px; padding-top: 10px; }
    .wi { display: flex; gap: 18px; }
    .wi h3 { font-size: 25px; margin-bottom: 10px; color: var(--ivory); font-family: var(--serif); font-weight: 400; }
    .wi p { font-size: 14.5px; }
    .rgrid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 0; align-items: stretch; }
    .rmap { min-height: 520px; border: 1px solid var(--line); overflow: hidden; }
    .rcard { background: var(--ivory); color: var(--ink-900); padding: 44px 40px; display: flex; flex-direction: column; gap: 16px; align-items: flex-start; }
    .rcard h2 { color: var(--ink-900); font-size: 40px; }
    .rcard .muted { color: #56665c; }
    .rcard .seg-pill { background: rgba(11,28,23,.06); border-color: rgba(11,28,23,.12); }
    .rcard .seg-pill button { color: #56665c; }
    .rcard .seg-pill button.on { background: var(--ink-900); color: var(--ivory); }
    .rcard ul { list-style: none; padding: 0; margin: 6px 0 0; width: 100%; }
    .rcard li a { display: grid; grid-template-columns: 1fr auto 20px; align-items: center; gap: 14px; padding: 15px 0; border-bottom: 1px solid rgba(11,28,23,.14); }
    .rcard li a:hover { color: var(--action-2); }
    .rcard .caps { color: #56665c; font-size: 10.5px; }
    .rcard .cname { font-size: 22px; color: var(--ink-900); }
    .sell { display: grid; grid-template-columns: 1fr 1fr; gap: 70px; align-items: center; }
    .simg { aspect-ratio: 5/4; overflow: hidden; background: var(--ink-800); }
    .simg img { width: 100%; height: 100%; object-fit: cover; }
    .stext { display: flex; flex-direction: column; gap: 18px; align-items: flex-start; }
    .stext h2 { font-size: clamp(32px, 4vw, 50px); }
    .stext p { color: var(--text-2); font-size: 16px; }
    @media (max-width: 1100px) { .track { grid-auto-columns: calc((100% - 24px) / 2); } .why, .sell { gap: 40px; } }
    @media (max-width: 820px) {
      .hero { padding-top: 44px; }
      .fields { flex-direction: column; }
      .collage { margin-top: 40px; padding-bottom: 40px; width: 900px; }
      .ci:nth-child(n+5) { display: none; }
      .ci:nth-child(odd) { height: 200px; margin-top: 40px; } .ci:nth-child(even) { height: 250px; } .ci:nth-child(3n) { height: 170px; margin-top: 70px; }
      .track { grid-auto-columns: 86%; }
      .why, .sell, .rgrid { grid-template-columns: 1fr; }
      .tiles { grid-template-columns: 1fr 1fr; grid-auto-rows: 170px; gap: 10px; }
      .tile:first-child, .tile:last-child { grid-column: span 2; }
      .tname { font-size: 22px; } .tbody { left: 14px; bottom: 14px; right: 56px; } .tgo { width: 34px; height: 34px; right: 12px; bottom: 14px; }
      .whygrid { grid-template-columns: 1fr; gap: 28px; }
      .whyimg { aspect-ratio: 16/10; }
      .rmap { min-height: 360px; }
      .rcard { padding: 30px 22px; }
      .stats b { font-size: 30px; }
      .band { padding: 56px 0; margin-top: 60px; }
      .sec { margin-top: 70px; }
    }
  `,
})
export class HomePage {
  private api = inject(ApiService);
  private router = inject(Router);
  protected i18n = inject(I18n);
  private trackEl = viewChild<ElementRef<HTMLDivElement>>('track');

  protected listingTypes: ListingType[] = ['Sale', 'Rent'];
  protected types = PROPERTY_TYPES;
  protected whyItems = [{ n: 1, icon: 'shield' }, { n: 2, icon: 'doc' }, { n: 3, icon: 'sparkle' }, { n: 4, icon: 'wa' }];
  protected listingType = signal<ListingType>('Sale');
  protected featType = signal<ListingType>('Sale');
  protected regionType = signal<ListingType>('Sale');
  protected tileType = signal<ListingType>('Sale');
  private typeCounts = toSignal(toObservable(this.tileType).pipe(
    switchMap((lt) => this.api.types(lt).pipe(catchError(() => of([] as TypeCount[]))))), { initialValue: [] as TypeCount[] });
  /** Six big tiles, one per kind of property, with live counts and the lowest price. */
  protected tiles = computed(() => (Object.keys(TYPE_IMAGES) as PropertyType[]).map((type) => {
    const c = this.typeCounts().find((x) => x.propertyType === type);
    return { type, img: TYPE_IMAGES[type]!, count: c?.count ?? 0, minPrice: c?.minPrice ?? 0 };
  }));
  protected q = '';
  protected type: PropertyType | '' = '';
  protected maxPrice: number | null = null;
  protected progress = signal(0);
  protected firstStep = signal(0);

  protected typeOptions = computed<SelectOption[]>(() => [
    { value: '', label: this.i18n.t('search.any') },
    ...this.types.map((t) => ({ value: t, label: this.i18n.t('type.' + t) })),
  ]);
  protected priceOptions = computed<SelectOption[]>(() => [
    { value: null, label: this.i18n.t('search.noLimit') },
    ...this.priceSteps().map((m) => ({ value: m, label: formatEur(m) })),
  ]);
  protected priceSteps = computed(() =>
    this.listingType() === 'Sale' ? [50000, 75000, 100000, 150000, 200000, 300000, 500000] : [200, 300, 400, 500, 750, 1000, 1500]);

  protected contact = toSignal(this.api.contact().pipe(catchError(() => of(null))));
  protected stats = toSignal(this.api.stats().pipe(catchError(() => of(null))));
  protected saleCities = toSignal(this.api.cities('Sale').pipe(catchError(() => of([]))), { initialValue: [] });
  protected regionCities = toSignal(toObservable(this.regionType).pipe(
    switchMap((lt) => this.api.cities(lt).pipe(catchError(() => of([]))))), { initialValue: [] });

  protected featured = toSignal(toObservable(this.featType).pipe(
    switchMap((lt) => this.api.search({ listingType: lt, pageSize: 9 }).pipe(map((r) => r.items), catchError(() => of([])))),
  ), { initialValue: [] });

  private collageRes = toSignal(this.api.search({ sort: 'newest', pageSize: 12 }).pipe(map((r) => r.items), catchError(() => of([]))), { initialValue: [] });
  /** Six homes with photos for the hero strip, preferring different cover photos. */
  protected collage = computed(() => {
    const withPhoto = this.collageRes().filter((p) => p.coverImage);
    const seen = new Set<string>();
    const unique = withPhoto.filter((p) => !seen.has(p.coverImage!) && seen.add(p.coverImage!));
    return [...unique, ...withPhoto.filter((p) => !unique.includes(p))].slice(0, 6);
  });

  constructor() {
    toObservable(this.featured).subscribe(() => setTimeout(() => { this.trackEl()?.nativeElement.scrollTo({ left: 0 }); this.onScroll(); }));
  }

  onScroll() {
    const el = this.trackEl()?.nativeElement;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const visible = el.scrollWidth ? (el.clientWidth / el.scrollWidth) * 100 : 100;
    this.firstStep.set(visible);
    this.progress.set(max <= 0 ? 100 : visible + (el.scrollLeft / max) * (100 - visible));
  }

  slide(dir: number) {
    const el = this.trackEl()?.nativeElement;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  }

  go() {
    const text = this.q.trim();
    const city = this.saleCities().find((c) => c.city.toLowerCase() === text.toLowerCase())?.city;
    this.router.navigate(['/kerko'], {
      queryParams: {
        listingType: this.listingType(), city: city || null, q: city ? null : text || null,
        propertyType: this.type || null, maxPrice: this.maxPrice,
      },
    });
  }
}
