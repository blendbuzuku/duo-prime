import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PropertyCard, toAres } from '../core/models';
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
          @if (p().isVerified) { <span class="tag ok"><app-icon name="check" [size]="12" />{{ 'card.verified' | t }}</span> }
          @if (dropped()) { <span class="tag drop"><app-icon name="down" [size]="12" />{{ dropAmount() | eur }}</span> }
          @else if (isNew()) { <span class="tag new">{{ 'card.new' | t }}</span> }
          @if (p().status === 'Reserved') { <span class="tag">{{ 'card.reserved' | t }}</span> }
        </div>
        <span class="count"><app-icon name="camera" [size]="12" />{{ p().imageCount }}@if (p().hasVideo) { · <app-icon name="video" [size]="12" /> }</span>
      </a>
      <button class="fav" type="button" (click)="fav.toggle(p().id)" [class.on]="fav.has(p().id)"
              [attr.aria-label]="(fav.has(p().id) ? 'card.saved' : 'card.save') | t" [attr.aria-pressed]="fav.has(p().id)">
        <app-icon [name]="fav.has(p().id) ? 'heartFill' : 'heart'" [size]="16" />
      </button>

      <a class="body" [routerLink]="['/prona', p().slug]">
        <div class="meta caps">
          <span>{{ 'type.' + p().propertyType | t }} · {{ p().city }}@if (p().neighborhood) { · {{ p().neighborhood }} }</span>
          <span class="ref">{{ 'card.ref' | t }}: {{ ref() }}@if (fav.seen(p().id)) { · <em>{{ 'card.seen' | t }}</em> }</span>
        </div>
        <h3 class="serif">{{ title() }}</h3>
        <div class="foot">
          <span class="facts caps">
            {{ p().areaM2 | num }} m²@if (p().propertyType === 'Land') { <i></i>{{ ares() | num }} {{ 'card.ari' | t }} }
            @else if (p().bedrooms) { <i></i>{{ p().bedrooms }} {{ 'card.bedsCaps' | t }} }
          </span>
          <span class="price">{{ p().price | eur }}@if (p().listingType === 'Rent') {<small>{{ 'card.month' | t }}</small>}</span>
        </div>
        <div class="extra">
          @if (p().listingType === 'Sale') {
            <span>≈ <b>{{ monthly() | eur }}</b> {{ 'card.perMonth' | t }}</span>
          } @else { <span>{{ p().pricePerM2 | eur }}/m²</span> }
          @if (p().priceVsAreaPercent != null) { <span [class]="fairClass()">{{ fairText() }}</span> }
        </div>
      </a>
    </article>
  `,
  styles: `
    :host { display: block; }
    .pc { position: relative; height: 100%; display: flex; flex-direction: column; overflow: hidden; border-radius: 4px;
      background: var(--ink-850); border: 1px solid var(--line); transition: border-color .25s, box-shadow .25s, transform .25s; }
    .pc:hover, .pc.hot { border-color: rgba(194,84,48,.6); box-shadow: 0 22px 50px rgba(0,0,0,.45); transform: translateY(-4px); }
    .media { position: relative; display: block; aspect-ratio: 16 / 11; overflow: hidden; background: var(--ink-800); }
    .media img { width: 100%; height: 100%; object-fit: cover; transition: transform .9s cubic-bezier(.2,.7,.2,1); }
    .pc:hover .media img { transform: scale(1.06); }
    .noimg { display: grid; place-items: center; height: 100%; color: var(--text-3); }
    .tags { position: absolute; top: 14px; left: 14px; right: 70px; display: flex; gap: 6px; flex-wrap: wrap; }
    .tag { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 12px; border-radius: 999px; font-size: 10.5px; font-weight: 800;
      letter-spacing: .12em; text-transform: uppercase; background: rgba(7,19,15,.72); color: #fff; backdrop-filter: blur(6px); }
    .tag.ok { color: #6ee7b7; } .tag.drop { color: #93c5fd; } .tag.new { background: var(--action); color: var(--action-ink); }
    .count { position: absolute; bottom: 12px; right: 12px; display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 10px; border-radius: 999px;
      background: rgba(7,19,15,.72); font-size: 11.5px; font-weight: 700; }
    .fav { position: absolute; top: 12px; right: 12px; height: 32px; width: 46px; border-radius: 999px; border: 0; cursor: pointer;
      display: grid; place-items: center; background: #fff; color: var(--ink-900); transition: transform .15s; }
    .fav:hover { transform: scale(1.06); }
    .fav.on { color: #e11d48; }
    .body { display: flex; flex-direction: column; flex: 1; padding: 18px 20px 18px; }
    .meta { display: flex; justify-content: space-between; gap: 10px; font-size: 10.5px; }
    .meta em { font-style: normal; color: #d6b26e; }
    .ref { color: var(--text-3); white-space: nowrap; }
    h3 { font-size: 23px; line-height: 1.2; margin: 14px 0 18px; color: var(--ivory);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .foot { margin-top: auto; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
    .facts { font-size: 10.5px; display: inline-flex; align-items: center; gap: 10px; color: var(--text); }
    .facts i { width: 1px; height: 11px; background: var(--text-3); }
    .price { font-size: 24px; white-space: nowrap; }
    .price small { font-family: var(--font); font-size: 12px; color: var(--text-2); margin-left: 2px; }
    .extra { display: flex; justify-content: space-between; gap: 10px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line); font-size: 12.5px; color: var(--text-2); }
    .extra b { color: var(--text); }
    .extra span:last-child { font-weight: 700; }
    .row { flex-direction: row; }
    .row .media { width: 44%; flex: none; aspect-ratio: auto; min-height: 240px; }
    .row .fav { left: calc(44% - 58px); right: auto; }
    .row h3 { font-size: 22px; }
    @media (max-width: 720px) { .row { flex-direction: column; } .row .media { width: 100%; aspect-ratio: 16/11; min-height: 0; } .row .fav { left: auto; right: 12px; } }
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
  protected ares = computed(() => toAres(this.p().areaM2));
  protected ref = computed(() => 'DP-' + String(this.p().id).padStart(4, '0'));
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
