import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PropertyCard } from '../core/models';
import { I18n, TPipe } from '../core/i18n';
import { EurPipe, LOAN_DEFAULTS, NumPipe, monthlyPayment } from '../core/format';
import { FavoritesService } from '../core/favorites.service';
import { Icon } from './icon';

@Component({
  selector: 'app-property-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TPipe, EurPipe, NumPipe, Icon],
  template: `
    <article class="pc" [class.row]="layout() === 'row'" [class.hot]="highlight()">
      <a class="media" [routerLink]="['/prona', p().slug]" [attr.aria-label]="title()">
        @if (p().coverImage) {
          <img [src]="p().coverImage" [alt]="title()" loading="lazy" />
        } @else {
          <div class="noimg"><app-icon name="camera" [size]="32" /></div>
        }
        <div class="tags">
          @if (p().isVerified) { <span class="badge badge-verified"><app-icon name="check" [size]="13" />{{ 'card.verified' | t }}</span> }
          @if (dropped()) { <span class="badge badge-drop"><app-icon name="down" [size]="13" />{{ dropAmount() | eur }}</span> }
          @else if (isNew()) { <span class="badge badge-new">{{ 'card.new' | t }}</span> }
          @if (p().status === 'Reserved') { <span class="badge badge-dark">{{ 'card.reserved' | t }}</span> }
        </div>
        <span class="count badge badge-dark"><app-icon name="camera" [size]="13" />{{ p().imageCount }}@if (p().hasVideo) { · <app-icon name="video" [size]="13" /> }</span>
      </a>
      <button class="fav" type="button" (click)="fav.toggle(p().id)" [class.on]="fav.has(p().id)"
              [attr.aria-label]="(fav.has(p().id) ? 'card.saved' : 'card.save') | t" [attr.aria-pressed]="fav.has(p().id)">
        <app-icon [name]="fav.has(p().id) ? 'heartFill' : 'heart'" [size]="18" />
      </button>

      <a class="body" [routerLink]="['/prona', p().slug]">
        <div class="top">
          <span class="price">{{ p().price | eur }}@if (p().listingType === 'Rent') {<small>{{ 'card.month' | t }}</small>}</span>
          <span class="ppm">{{ p().pricePerM2 | eur }}/m²</span>
          @if (fav.seen(p().id)) { <span class="seen">· {{ 'card.seen' | t }}</span> }
        </div>
        <h3>{{ title() }}</h3>
        <div class="facts">
          @if (p().bedrooms) { <span><app-icon name="bed" [size]="15" />{{ p().bedrooms }} {{ 'card.beds' | t }}</span> }
          <span><app-icon name="bath" [size]="15" />{{ p().bathrooms }}</span>
          <span><app-icon name="area" [size]="15" />{{ p().areaM2 | num }} m²</span>
          @if (p().floor != null) { <span><app-icon name="floor" [size]="15" />{{ p().floor }}</span> }
        </div>
        <div class="foot">
          @if (p().listingType === 'Sale') {
            <span class="mo">≈ <b>{{ monthly() | eur }}</b> {{ 'card.perMonth' | t }}</span>
          } @else {
            <span class="mo"><app-icon name="pin" [size]="14" /> {{ p().neighborhood || p().city }}</span>
          }
          @if (p().priceVsAreaPercent != null) {
            <span class="fair" [class]="fairClass()">{{ fairText() }}</span>
          }
        </div>
      </a>
    </article>
  `,
  styles: `
    :host { display: block; }
    .pc { position: relative; height: 100%; display: flex; flex-direction: column; border-radius: var(--radius); overflow: hidden;
      background: linear-gradient(180deg, rgba(20,50,104,.5), rgba(10,29,63,.75)); border: 1px solid var(--line);
      transition: transform .2s ease, border-color .2s, box-shadow .2s; }
    .pc:hover, .pc.hot { transform: translateY(-3px); border-color: rgba(255,178,30,.55); box-shadow: 0 16px 40px rgba(0,0,0,.4); }
    .media { position: relative; display: block; aspect-ratio: 4 / 3; overflow: hidden; background: var(--navy-800); }
    .media img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s ease; }
    .pc:hover .media img { transform: scale(1.05); }
    .noimg { display: grid; place-items: center; height: 100%; color: var(--text-3); }
    .tags { position: absolute; top: 12px; left: 12px; right: 60px; display: flex; gap: 6px; flex-wrap: wrap; }
    .tags .badge { background: rgba(5,15,36,.86); box-shadow: 0 4px 12px rgba(0,0,0,.3); }
    .count { position: absolute; bottom: 10px; right: 10px; }
    .fav { position: absolute; top: 10px; right: 10px; width: 40px; height: 40px; border-radius: 50%; border: 0; cursor: pointer;
      display: grid; place-items: center; background: rgba(5,15,36,.65); color: #fff; backdrop-filter: blur(6px); transition: transform .15s; }
    .fav:hover { transform: scale(1.08); }
    .fav.on { color: #ff5d7a; background: #fff; }
    .body { display: flex; flex-direction: column; gap: 6px; padding: 14px 16px 16px; flex: 1; }
    .top { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
    .price { font-size: 22px; }
    .price small { font-size: 13px; color: var(--text-2); font-weight: 600; margin-left: 2px; }
    .seen { font-size: 12px; color: #c4b5fd; font-weight: 600; }
    h3 { font-size: 14.5px; font-weight: 600; color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .facts { display: flex; gap: 14px; flex-wrap: wrap; font-size: 13px; color: var(--text); font-weight: 600; }
    .facts span { display: inline-flex; align-items: center; gap: 5px; }
    .facts app-icon { color: var(--text-3); }
    .foot { margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--line); display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12.5px; }
    .mo { color: var(--text-2); display: inline-flex; align-items: center; gap: 4px; }
    .mo b { color: var(--text); }
    .fair { font-weight: 700; }
    .row { flex-direction: row; }
    .row .media { width: 300px; flex: none; aspect-ratio: auto; min-height: 210px; }
    .row .fav { left: 250px; right: auto; }
    @media (max-width: 720px) { .row { flex-direction: column; } .row .media { width: 100%; aspect-ratio: 4/3; min-height: 0; } .row .fav { left: auto; right: 10px; } }
  `,
})
export class PropertyCardComponent {
  readonly p = input.required<PropertyCard>();
  readonly layout = input<'grid' | 'row'>('grid');
  readonly highlight = input(false);
  protected fav = inject(FavoritesService);
  private i18n = inject(I18n);

  protected title = computed(() => this.i18n.pick(this.p().title, this.p().titleEn));
  protected dropped = computed(() => (this.p().previousPrice ?? 0) > this.p().price);
  protected dropAmount = computed(() => -((this.p().previousPrice ?? 0) - this.p().price));
  protected isNew = computed(() => Date.now() - new Date(this.p().createdAt).getTime() < 7 * 864e5);
  protected monthly = computed(() =>
    Math.round(monthlyPayment(this.p().price * (1 - LOAN_DEFAULTS.downPct / 100), LOAN_DEFAULTS.rate, LOAN_DEFAULTS.years)));
  protected fairClass = computed(() => {
    const v = this.p().priceVsAreaPercent ?? 0;
    return 'fair ' + (v <= -5 ? 'fair-good' : v <= 8 ? 'fair-ok' : 'fair-high');
  });
  protected fairText = computed(() => {
    this.i18n.lang();
    const v = this.p().priceVsAreaPercent ?? 0;
    if (v <= -5) return `✓ ${Math.abs(v)}% ${this.i18n.t('card.belowArea')}`;
    if (v <= 8) return this.i18n.t('card.fair');
    return `${v}% ${this.i18n.t('card.aboveArea')}`;
  });
}
