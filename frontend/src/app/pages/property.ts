import { Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18n, TPipe } from '../core/i18n';
import { EurPipe, LOAN_DEFAULTS, NumPipe, dayMonth, formatEur, monthlyPayment } from '../core/format';
import { FavoritesService } from '../core/favorites.service';
import { PropertyDetail, hasRooms, toAres } from '../core/models';
import { Icon } from '../shared/icon';
import { SelectComponent, SelectOption } from '../shared/select';
import { ListingMap } from '../shared/listing-map';
import { InquiryForm } from '../shared/inquiry-form';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ok'; p: PropertyDetail };

@Component({
  selector: 'app-property',
  imports: [SelectComponent, RouterLink, FormsModule, TPipe, EurPipe, NumPipe, Icon, ListingMap, InquiryForm],
  template: `
    @switch (state().status) {
      @case ('loading') { <div class="container"><div class="skeleton" style="height:420px;margin-top:24px"></div></div> }
      @case ('error') {
        <div class="container notfound card panel">
          <h2>{{ 'p.notFound' | t }}</h2>
          <a class="btn btn-action" routerLink="/kerko">{{ 'nav.search' | t }}<span class="knob"><app-icon name="arrow" [size]="16" /></span></a>
        </div>
      }
      @case ('ok') {
        @let p = prop()!;
        <div class="container">
          <div class="crumbs">
            <a routerLink="/kerko" [queryParams]="{ listingType: p.listingType }"><app-icon name="back" [size]="15" /> {{ 'p.back' | t }}</a>
            <span class="faint">/ {{ p.city }} @if (p.neighborhood) { / {{ p.neighborhood }} }</span>
          </div>

          <!-- Gallery -->
          <div class="gallery" [class]="'gallery n' + Math.min(Math.max(p.images.length, 1), 5)">
            @for (img of p.images.slice(0, 5); track img.id; let i = $index) {
              <button type="button" class="gimg" [class.main]="i === 0" (click)="open(i)" [attr.aria-label]="('p.photos' | t) + ' ' + (i + 1)">
                <img [src]="img.url" [alt]="title() + ' ' + (i + 1)" [attr.loading]="i === 0 ? 'eager' : 'lazy'" />
              </button>
            } @empty { <div class="gimg main noimg"><app-icon name="camera" [size]="40" /></div> }
            <div class="gbtns">
              @if (p.images.length) { <button class="btn btn-sm glass" type="button" (click)="open(0)"><app-icon name="camera" [size]="15" />{{ p.images.length }} {{ 'p.photos' | t }}</button> }
              @if (p.videoFileUrl) { <button class="btn btn-sm glass" type="button" (click)="playVideo()"><app-icon name="video" [size]="15" />{{ 'p.video' | t }}</button> }
              @else if (p.videoUrl) { <a class="btn btn-sm glass" [href]="p.videoUrl" target="_blank" rel="noopener"><app-icon name="video" [size]="15" />{{ 'p.video' | t }}</a> }
              @if (p.virtualTourUrl) { <a class="btn btn-sm glass" [href]="p.virtualTourUrl" target="_blank" rel="noopener"><app-icon name="cube" [size]="15" />{{ 'p.tour' | t }}</a> }
            </div>
          </div>

          <div class="layout">
            <div class="main">
              <div class="badges">
                @if (p.isVerified) { <span class="badge badge-verified"><app-icon name="shield" [size]="13" />{{ 'p.verifiedOn' | t }}@if (p.verifiedAt) { · {{ shortDate(p.verifiedAt) }} }</span> }
                @if (p.ownershipChecked) { <span class="badge badge-neutral"><app-icon name="doc" [size]="13" />{{ 'p.ownership' | t }}</span> }
                @if (dropped()) { <span class="badge badge-drop"><app-icon name="down" [size]="13" />{{ 'p.priceDrop' | t }} {{ (p.previousPrice! - p.price) | eur }}</span> }
                @if (p.status === 'Reserved') { <span class="badge badge-new">{{ 'card.reserved' | t }}</span> }
              </div>
              <h1>{{ title() }}</h1>
              <p class="addr"><app-icon name="pin" [size]="16" /> {{ addressLine() }}</p>

              <div class="facts">
                <div><b>{{ 'type.' + p.propertyType | t }}</b><span>{{ (p.listingType === 'Sale' ? 'nav.buy' : 'nav.rent') | t }}</span></div>
                @if (p.propertyType === 'Land') {
                  <div><b>{{ p.areaM2 | num }} m²</b><span>{{ 'p.plot' | t }}</span></div>
                  <div><b>{{ ares(p.areaM2) | num }}</b><span>{{ 'p.ares' | t }}</span></div>
                  <div><b>{{ p.pricePerM2 * 100 | eur }}</b><span>{{ 'p.ppa' | t }}</span></div>
                } @else {
                  @if (rooms(p)) { <div><b>{{ p.bedrooms }}</b><span>{{ 'p.beds' | t }}</span></div> }
                  @if (p.bathrooms) { <div><b>{{ p.bathrooms }}</b><span>{{ 'p.baths' | t }}</span></div> }
                  <div><b>{{ p.areaM2 | num }} m²</b><span>{{ (rooms(p) ? 'p.area' : 'p.space') | t }}</span></div>
                  @if (p.floor != null) { <div><b>{{ p.floor }}@if (p.totalFloors) { / {{ p.totalFloors }} }</b><span>{{ 'p.floor' | t }}@if (p.hasElevator) { · {{ 'p.elevator' | t }} }</span></div> }
                  @if (p.yearBuilt) { <div><b>{{ p.yearBuilt }}</b><span>{{ 'p.built' | t }}</span></div> }
                }
              </div>

              @if (p.videoFileUrl) {
                <div class="card box vcard" id="video">
                  <h3 class="panel-h">{{ 'p.video' | t }}</h3>
                  <video #vid [src]="p.videoFileUrl" controls playsinline preload="metadata" [attr.poster]="p.images[0]?.url ?? null"></video>
                </div>
              }

              <!-- Fair price -->
              <div class="card panel box">
                <h3>{{ 'p.fairTitle' | t }}</h3>
                @if (p.priceVsAreaPercent != null && p.areaAvgPricePerM2) {
                  <p class="fairline">
                    <b [class]="fairClass()">{{ fairWord() }}</b>
                    {{ 'p.fairText1' | t }} <b>{{ p.pricePerM2 | eur }}/m²</b>. {{ 'p.fairText2' | t }} {{ p.neighborhood || p.city }} {{ 'p.fairText3' | t }}
                    <b>{{ p.areaAvgPricePerM2 | eur }}/m²</b> ({{ abs(p.priceVsAreaPercent) }}% {{ (p.priceVsAreaPercent <= 0 ? 'p.fairBelow' : 'p.fairAbove') | t }}).
                  </p>
                  <div class="meter"><i [style.left.%]="meterPos()"><em>{{ 'p.thisHome' | t }}</em></i></div>
                  <div class="scale"><span>{{ 'p.below' | t }}</span><span>{{ 'p.areaAvg' | t }} {{ p.areaAvgPricePerM2 | eur }}/m²</span><span>{{ 'p.above' | t }}</span></div>
                  <p class="faint note">{{ 'p.basedOn' | t }} {{ p.comparableCount }} {{ 'p.similar' | t }}.</p>
                } @else {
                  <p class="muted">{{ 'p.fairNone' | t }}</p>
                }
              </div>

              <!-- Monthly cost -->
              @if (p.listingType === 'Sale') {
                <div class="card panel box">
                  <h3>{{ 'p.calcTitle' | t }}</h3>
                  <div class="calc">
                    <label class="field"><span class="label">{{ 'p.down' | t }} ({{ downPct() }}%)</span>
                      <input type="range" min="10" max="70" step="5" [ngModel]="downPct()" (ngModelChange)="downPct.set(+$event)" /></label>
                    <div class="field"><span class="label">{{ 'p.years' | t }}</span>
                      <app-select class="block" [ngModel]="years()" (ngModelChange)="years.set(+$event)" [options]="yearOptions" [ariaLabel]="'p.years' | t" /></div>
                    <label class="field"><span class="label">{{ 'p.rate' | t }}</span>
                      <input class="input" type="number" min="0" max="20" step="0.1" [ngModel]="rate()" (ngModelChange)="rate.set(+$event)" /></label>
                  </div>
                  <div class="calcres">
                    <div><span class="big">{{ monthly() | eur }}</span> <span class="muted">{{ 'p.monthly' | t }}</span></div>
                    <div class="muted small">{{ 'p.down' | t }}: <b>{{ downAmount() | eur }}</b></div>
                  </div>
                  <p class="faint note">{{ 'p.calcNote' | t }}</p>
                </div>
              }

              <div class="card panel box">
                <h3>{{ 'p.about' | t }}</h3>
                <p class="desc">{{ description() }}</p>
                @if (p.features.length || p.hasParking || p.isFurnished || p.hasElevator) {
                  <h4>{{ 'p.features' | t }}</h4>
                  <ul class="feat">
                    @if (p.hasElevator) { <li><app-icon name="check" [size]="15" />{{ 'p.elevator' | t }}</li> }
                    @if (p.hasParking) { <li><app-icon name="check" [size]="15" />{{ 'p.parking' | t }}</li> }
                    @if (p.isFurnished) { <li><app-icon name="check" [size]="15" />{{ 'p.furnished' | t }}</li> }
                    @for (f of p.features; track f) { <li><app-icon name="check" [size]="15" />{{ f }}</li> }
                  </ul>
                }
              </div>

              @if (p.latitude != null && p.longitude != null) {
                <div class="card box mapcard">
                  <h3 class="panel-h">{{ 'p.location' | t }}</h3>
                  <div class="minimap"><app-listing-map [single]="{ lat: p.latitude, lng: p.longitude }" /></div>
                </div>
              }
            </div>

            <!-- Contact -->
            <aside class="side">
              <div class="card panel contact">
                <div class="price">{{ p.price | eur }}@if (p.listingType === 'Rent') {<small>{{ 'card.month' | t }}</small>}</div>
                <div class="muted small">{{ p.pricePerM2 | eur }}/m²@if (p.listingType === 'Sale') { · ≈ {{ defaultMonthly() | eur }} {{ 'card.perMonth' | t }} }</div>
                @if (contact(); as c) {
                  <a class="btn btn-wa btn-block btn-lg tip" [attr.data-tip]="ownerTip(c.ownerName)" [href]="waLink(c.whatsApp)" target="_blank" rel="noopener"><app-icon name="wa" [size]="20" />{{ 'p.chatWa' | t }}</a>
                  <div class="two">
                    <a class="btn tip" [attr.data-tip]="ownerTip(c.ownerName)" [href]="'tel:' + c.phone"><app-icon name="phone" [size]="16" />{{ 'p.call' | t }}</a>
                    <button class="btn" type="button" (click)="share()"><app-icon name="share" [size]="16" />{{ copied() ? ('p.copied' | t) : ('p.share' | t) }}</button>
                  </div>
                }
                <h4 class="askh"><app-icon name="mail" [size]="15" />{{ 'p.ask' | t }}</h4>
                <app-inquiry-form [propertyId]="p.id" type="Contact" />
                <button class="btn btn-ghost btn-sm favbtn" type="button" (click)="fav.toggle(p.id)">
                  <app-icon [name]="fav.has(p.id) ? 'heartFill' : 'heart'" [size]="16" />{{ (fav.has(p.id) ? 'card.saved' : 'card.save') | t }}
                </button>
              </div>
            </aside>
          </div>
        </div>

        <!-- Mobile sticky actions -->
        @if (contact(); as c) {
          <div class="mbar">
            <a class="btn icon-btn" [href]="'tel:' + c.phone" [attr.aria-label]="'p.call' | t"><app-icon name="phone" /></a>
            <a class="btn btn-wa grow" [href]="waLink(c.whatsApp)" target="_blank" rel="noopener"><app-icon name="wa" [size]="18" />WhatsApp</a>
          </div>
        }

        <!-- Lightbox -->
        @if (lightbox() != null) {
          <div class="lb" role="dialog" aria-modal="true" (click)="lightbox.set(null)" (keydown.escape)="lightbox.set(null)" tabindex="-1">
            <button class="btn icon-btn lbclose" type="button" (click)="lightbox.set(null)" aria-label="Close"><app-icon name="close" /></button>
            <button class="btn icon-btn lbnav prev" type="button" (click)="$event.stopPropagation(); step(-1)" aria-label="Previous"><app-icon name="chevL" /></button>
            <img [src]="p.images[lightbox()!].url" [alt]="title()" (click)="$event.stopPropagation()" />
            <button class="btn icon-btn lbnav next" type="button" (click)="$event.stopPropagation(); step(1)" aria-label="Next"><app-icon name="chevR" /></button>
            <span class="lbcount">{{ lightbox()! + 1 }} / {{ p.images.length }}</span>
          </div>
        }
      }
    }
  `,
  styles: `
    .panel h3, .panel-h, h3 { font-family: var(--serif); font-weight: 400; font-size: 23px; color: var(--ivory); letter-spacing: 0; }
    .crumbs { display: flex; gap: 10px; align-items: center; padding: 18px 0; font-size: 14px; }
    .crumbs a { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; color: var(--text-2); }
    .crumbs a:hover { color: var(--gold); }
    .notfound { margin-top: 40px; display: flex; flex-direction: column; gap: 18px; align-items: flex-start; }
    .gallery { position: relative; display: grid; grid-template-columns: 2fr 1fr 1fr; grid-template-rows: 210px 210px; gap: 8px; border-radius: 22px; overflow: hidden; }
    .gallery.n1 { grid-template-columns: 1fr; grid-template-rows: 440px; }
    .gallery.n2, .gallery.n3 { grid-template-columns: 2fr 1fr; }
    .gallery.n2 .gimg { grid-row: span 2; }
    .gallery.n4 .gimg:nth-child(4) { grid-row: span 2; }
    .gimg { border: 0; padding: 0; cursor: zoom-in; background: var(--ink-800); overflow: hidden; }
    .gimg img { width: 100%; height: 100%; object-fit: cover; transition: transform .4s; }
    .gimg:hover img { transform: scale(1.04); }
    .gimg.main { grid-row: span 2; }
    .noimg { display: grid; place-items: center; color: var(--text-3); }
    .gbtns { position: absolute; left: 14px; bottom: 14px; display: flex; gap: 8px; flex-wrap: wrap; }
    .glass { background: rgba(7,19,15,.72); backdrop-filter: blur(8px); border-color: rgba(255,255,255,.18); }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 390px; gap: 34px; margin-top: 28px; align-items: start; }
    .badges { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
    h1 { font-size: clamp(26px, 3.2vw, 36px); font-weight: 800; }
    .addr { display: flex; align-items: center; gap: 6px; color: var(--text-2); margin-top: 8px; }
    .vcard { padding: 0; overflow: hidden; margin-top: 18px; }
    .vcard h3 { padding: 18px 22px; }
    .vcard video { display: block; width: 100%; max-height: 520px; background: #000; }
    .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin: 22px 0 6px; }
    .facts div { padding: 14px; border-radius: 14px; background: rgba(255,255,255,.04); border: 1px solid var(--line); display: flex; flex-direction: column; }
    .facts b { font-size: 18px; }
    .facts span { font-size: 12.5px; color: var(--text-3); }
    .box { margin-top: 18px; }
    .box h3 { font-size: 23px; margin-bottom: 12px; }
    .box h4 { margin: 18px 0 10px; font-size: 15px; }
    .fairline { color: var(--text-2); }
    .fairline b { color: var(--text); }
    .fairline b.fair-good { color: var(--good); } .fairline b.fair-ok { color: var(--warn); } .fairline b.fair-high { color: var(--bad); }
    .meter { position: relative; height: 10px; border-radius: 6px; margin: 40px 0 10px; background: linear-gradient(90deg, #22c55e, #facc15 50%, #ef4444); }
    .meter i { position: absolute; top: -9px; width: 6px; height: 28px; margin-left: -3px; border-radius: 3px; background: #fff; box-shadow: 0 0 0 3px var(--ink-900); }
    .meter em { position: absolute; bottom: 34px; left: 50%; transform: translateX(-50%); font-style: normal; font-size: 12px; font-weight: 800; white-space: nowrap;
      background: #fff; color: var(--ink-900); padding: 2px 8px; border-radius: 6px; }
    .scale { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-3); gap: 6px; }
    .note { font-size: 12.5px; margin-top: 10px; }
    .calc { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 14px; align-items: end; }
    .calc input[type=range] { accent-color: var(--action); width: 100%; height: 46px; }
    .calcres { display: flex; justify-content: space-between; align-items: baseline; margin-top: 16px; flex-wrap: wrap; gap: 8px; }
    .big { margin-right: 6px; font-size: 34px; font-weight: 800; letter-spacing: -.03em; color: var(--gold); }
    .small { font-size: 13px; }
    .desc { white-space: pre-line; color: var(--text-2); }
    .feat { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; }
    .feat li { display: flex; align-items: center; gap: 8px; }
    .feat app-icon { color: var(--good); }
    .mapcard { overflow: hidden; }
    .panel-h { padding: 20px 22px 0; }
    .minimap { height: 300px; margin-top: 14px; }
    .side { position: sticky; top: 90px; }
    .contact { display: flex; flex-direction: column; gap: 12px; border-color: rgba(194,84,48,.3); box-shadow: var(--shadow); }
    .contact .price { font-size: 34px; }
    .contact .price small { font-size: 15px; color: var(--text-2); }
    .agent { display: flex; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .av { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: var(--ink-600); color: var(--gold); }
    .tip { position: relative; }
    .tip::after { content: attr(data-tip); position: absolute; left: 50%; bottom: calc(100% + 10px); transform: translate(-50%, 4px);
      padding: 8px 12px; border-radius: 10px; background: var(--ivory); color: var(--ink-900); font-size: 12.5px; font-weight: 700;
      letter-spacing: 0; text-transform: none; white-space: nowrap; box-shadow: 0 10px 30px rgba(0,0,0,.45);
      opacity: 0; pointer-events: none; transition: opacity .15s, transform .15s; z-index: 5; }
    .tip::before { content: ''; position: absolute; left: 50%; bottom: calc(100% + 4px); transform: translate(-50%, 4px); border: 6px solid transparent;
      border-top-color: var(--ivory); border-bottom: 0; opacity: 0; transition: opacity .15s, transform .15s; z-index: 5; }
    .tip:hover::after, .tip:focus-visible::after, .tip:hover::before, .tip:focus-visible::before { opacity: 1; transform: translate(-50%, 0); }
    .agent app-icon[name=star] { color: var(--gold); }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .askh { display: flex; align-items: center; gap: 8px; margin: 10px 0 0; padding-top: 14px; border-top: 1px solid var(--line); font-size: 14px; font-weight: 700; color: var(--text-2); }
    .favbtn { align-self: center; }
    .mbar { display: none; }
    .lb { position: fixed; inset: 0; z-index: 2000; background: rgba(3,10,8,.94); display: grid; place-items: center; }
    .lb img { max-width: 92vw; max-height: 86vh; object-fit: contain; border-radius: 12px; }
    .lbclose { position: absolute; top: 18px; right: 18px; }
    .lbnav { position: absolute; top: 50%; transform: translateY(-50%); }
    .prev { left: 18px; } .next { right: 18px; }
    .lbcount { position: absolute; bottom: 20px; color: var(--text-2); font-weight: 700; }
    @media (max-width: 980px) {
      .layout { grid-template-columns: 1fr; }
      .side { position: static; }
      .facts { grid-template-columns: repeat(3, 1fr); }
      .gallery { grid-template-columns: 1fr 1fr; grid-template-rows: 260px 120px; }
      .gallery .gimg:nth-child(n+4) { display: none; }
      .gimg.main { grid-column: span 2; grid-row: auto; }
      .gallery.n1, .gallery.n2 { grid-template-columns: 1fr; grid-template-rows: 280px; }
      .gallery.n1 .gimg.main, .gallery.n2 .gimg.main { grid-column: auto; }
      .gallery.n2 .gimg { grid-row: auto; }
      .gallery.n2 .gimg:not(.main) { display: none; }
      .gallery.n3 { grid-template-columns: 1fr 1fr; }
      .calc { grid-template-columns: 1fr; }
      .mbar { display: flex; gap: 8px; position: fixed; left: 0; right: 0; bottom: 0; z-index: 950; padding: 10px 14px 16px; background: rgba(11,28,23,.95); border-top: 1px solid var(--line); backdrop-filter: blur(10px); }
      .mbar .grow { flex: 1; }
      .mbar .icon-btn { flex: none; }
      :host { display: block; padding-bottom: 80px; }
    }
  `,
})
export class PropertyPage {
  readonly slug = input.required<string>();
  private api = inject(ApiService);
  private titleSvc = inject(Title);
  protected i18n = inject(I18n);
  protected fav = inject(FavoritesService);
  protected contact = toSignal(this.api.contact().pipe(catchError(() => of(null))));

  protected state = toSignal(toObservable(this.slug).pipe(
    switchMap((s) => this.api.property(s).pipe(
      map((p): State => ({ status: 'ok', p })),
      catchError(() => of<State>({ status: 'error' })),
      startWith<State>({ status: 'loading' }),
    )),
  ), { initialValue: { status: 'loading' } as State });

  protected Math = Math;
  protected ownerTip(name: string) {
    return name ? `${this.i18n.t('p.ownerReplies')} ${name}` : this.i18n.t('owner.p3.t');
  }
  protected yearOptions: SelectOption[] = [10, 15, 20, 25, 30].map((y) => ({ value: y, label: String(y) }));
  private vid = viewChild<ElementRef<HTMLVideoElement>>('vid');
  playVideo() {
    const v = this.vid()?.nativeElement;
    if (!v) return;
    v.scrollIntoView({ behavior: 'smooth', block: 'center' });
    v.play().catch(() => {});
  }
  protected ares = toAres;
  protected rooms = (p: PropertyDetail) => hasRooms(p.propertyType);
  protected prop = computed(() => { const s = this.state(); return s.status === 'ok' ? s.p : null; });
  protected title = computed(() => { const p = this.prop(); return p ? this.i18n.pick(p.title, p.titleEn) : ''; });
  protected description = computed(() => { const p = this.prop(); return p ? this.i18n.pick(p.description, p.descriptionEn) : ''; });
  protected addressLine = computed(() => { const p = this.prop(); return p ? [p.address, p.neighborhood, p.city].filter(Boolean).join(', ') : ''; });
  protected dropped = computed(() => (this.prop()?.previousPrice ?? 0) > (this.prop()?.price ?? 0));

  protected lightbox = signal<number | null>(null);
  protected copied = signal(false);
  protected downPct = signal(LOAN_DEFAULTS.downPct);
  protected years = signal(LOAN_DEFAULTS.years);
  protected rate = signal(LOAN_DEFAULTS.rate);
  protected downAmount = computed(() => Math.round((this.prop()?.price ?? 0) * this.downPct() / 100));
  protected monthly = computed(() => Math.round(monthlyPayment((this.prop()?.price ?? 0) - this.downAmount(), this.rate(), this.years())));
  protected defaultMonthly = computed(() =>
    Math.round(monthlyPayment((this.prop()?.price ?? 0) * (1 - LOAN_DEFAULTS.downPct / 100), LOAN_DEFAULTS.rate, LOAN_DEFAULTS.years)));

  /** -30% maps to the far left, +30% to the far right. */
  protected meterPos = computed(() => Math.max(3, Math.min(97, 50 + (this.prop()?.priceVsAreaPercent ?? 0) * (50 / 30))));
  protected fairClass = computed(() => { const v = this.prop()?.priceVsAreaPercent ?? 0; return v <= -5 ? 'fair-good' : v <= 8 ? 'fair-ok' : 'fair-high'; });
  protected fairWord = computed(() => { this.i18n.lang(); const v = this.prop()?.priceVsAreaPercent ?? 0;
    return this.i18n.t(v <= -5 ? 'p.fairGood' : v <= 8 ? 'p.fairOk' : 'p.fairHigh'); });

  constructor() {
    effect(() => {
      const p = this.prop();
      if (p) { this.titleSvc.setTitle(`${this.title()} · ${formatEur(p.price)} · DUO PRIME`); this.fav.markSeen(p.id); }
    });
  }

  abs(n: number) { return Math.abs(n); }
  shortDate(iso: string) { return dayMonth(new Date(iso), this.i18n.lang()); }
  open(i: number) { this.lightbox.set(i); }
  step(d: number) { const n = this.prop()?.images.length ?? 0; if (n) this.lightbox.update((i) => ((i ?? 0) + d + n) % n); }

  waLink(number: string) {
    const p = this.prop();
    const text = this.i18n.lang() === 'sq'
      ? `Përshëndetje! Jam i interesuar për: ${this.title()} (${formatEur(p?.price)}) ${location.href}`
      : `Hello! I'm interested in: ${this.title()} (${formatEur(p?.price)}) ${location.href}`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }

  async share() {
    const url = location.href;
    if (navigator.share) { try { await navigator.share({ title: this.title(), url }); return; } catch { /* cancelled */ } }
    await navigator.clipboard?.writeText(url);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

}
