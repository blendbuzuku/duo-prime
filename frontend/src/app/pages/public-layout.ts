import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { I18n, TPipe } from '../core/i18n';
import { FavoritesService } from '../core/favorites.service';
import { ApiService } from '../core/api.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TPipe, Icon, Logo],
  template: `
    <!-- Thin info bar -->
    <div class="info">
      <div class="container irow">
        @if (contact(); as c) {
          <a [href]="'tel:' + c.phone"><app-icon name="phone" [size]="14" />{{ 'top.call' | t }}</a>
          <a [href]="'https://wa.me/' + c.whatsApp" target="_blank" rel="noopener"><app-icon name="wa" [size]="14" />{{ 'top.write' | t }}</a>
        }
        <a routerLink="/te-ruajturat"><app-icon name="heart" [size]="14" />{{ 'nav.saved' | t }}@if (fav.count()) { <b>({{ fav.count() }})</b> }</a>
        <span class="langs">
          <button type="button" [class.on]="i18n.lang() === 'sq'" (click)="i18n.set('sq')">SQ</button>
          <i></i>
          <button type="button" [class.on]="i18n.lang() === 'en'" (click)="i18n.set('en')">EN</button>
        </span>
      </div>
    </div>

    <header class="top">
      <div class="container bar">
        <a routerLink="/" class="brand" aria-label="DUO PRIME"><app-logo [size]="20" /></a>
        <div class="grow"></div>
        <nav class="nav">
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Sale' }">{{ 'nav.buy' | t }}</a>
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Rent' }">{{ 'nav.rent' | t }}</a>
          <a routerLink="/rreth-nesh" routerLinkActive="on">{{ 'nav.about' | t }}</a>
          <a routerLink="/kontakt" routerLinkActive="on">{{ 'nav.contact' | t }}</a>
        </nav>
        <button class="menu" type="button" (click)="menu.set(!menu())" [attr.aria-expanded]="menu()">
          {{ 'menu' | t }} <app-icon [name]="menu() ? 'close' : 'list'" [size]="16" />
        </button>
      </div>
    </header>

    <!-- Full-screen menu -->
    @if (menu()) {
      <div class="overlay" (click)="menu.set(false)">
        <nav class="big" (click)="$event.stopPropagation()">
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Sale' }" (click)="menu.set(false)">{{ 'nav.buy' | t }}</a>
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Rent' }" (click)="menu.set(false)">{{ 'nav.rent' | t }}</a>
          <a routerLink="/te-ruajturat" (click)="menu.set(false)">{{ 'nav.saved' | t }}</a>
          <a routerLink="/rreth-nesh" (click)="menu.set(false)">{{ 'nav.about' | t }}</a>
          <a routerLink="/kontakt" (click)="menu.set(false)">{{ 'nav.contact' | t }}</a>
          @if (contact(); as c) {
            <div class="mcontact">
              <a class="btn btn-wa" [href]="'https://wa.me/' + c.whatsApp" target="_blank" rel="noopener"><app-icon name="wa" />WhatsApp</a>
              <a class="btn btn-outline" [href]="'tel:' + c.phone"><app-icon name="phone" />{{ c.phone }}</a>
            </div>
          }
        </nav>
      </div>
    }

    <main><router-outlet /></main>

    <!-- Always-visible search button -->
    @if (showFind()) {
    <a class="find btn btn-action" routerLink="/kerko"><app-icon name="search" [size]="17" />{{ 'find.btn' | t }}</a>
    }

    <footer class="foot">
      <div class="container">
        <div class="ftop">
          <h2>{{ 'footer.tag' | t }}</h2>
          @if (contact(); as c) {
            <div class="fcta">
              <a class="btn btn-wa" [href]="'https://wa.me/' + c.whatsApp" target="_blank" rel="noopener"><app-icon name="wa" />WhatsApp</a>
              <a class="btn btn-outline" [href]="'tel:' + c.phone"><app-icon name="phone" />{{ c.phone }}</a>
            </div>
          }
        </div>
        <div class="cols">
          <div><app-logo [size]="18" /></div>
          <div class="links">
            <span class="caps">DUO PRIME</span>
            <a routerLink="/kerko" [queryParams]="{ listingType: 'Sale' }">{{ 'nav.buy' | t }}</a>
            <a routerLink="/kerko" [queryParams]="{ listingType: 'Rent' }">{{ 'nav.rent' | t }}</a>
            <a routerLink="/te-ruajturat">{{ 'nav.saved' | t }}</a>
            <a routerLink="/rreth-nesh">{{ 'nav.about' | t }}</a>
            <a routerLink="/kontakt">{{ 'nav.contact' | t }}</a>
          </div>
          @if (contact(); as c) {
            <div class="links">
              <span class="caps">{{ 'nav.contact' | t }}</span>
              <a [href]="'tel:' + c.phone">{{ c.phone }}</a>
              <a [href]="'mailto:' + c.email">{{ c.email }}</a>
              <span class="faint">{{ c.address }}</span>
            </div>
          }
        </div>
        <div class="legal faint">© {{ year }} {{ contact()?.companyName ?? 'DUO PRIME SH.P.K.' }}@if (contact()?.businessNumber; as nui) { · {{ 'footer.nui' | t }}: {{ nui }} } · {{ 'footer.rights' | t }}</div>
      </div>
    </footer>
  `,
  styles: `
    .info { background: var(--ink-950); border-bottom: 1px solid var(--line); font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
    .irow { display: flex; justify-content: flex-end; align-items: center; gap: 26px; height: 36px; color: var(--text-2); }
    .irow a { display: inline-flex; align-items: center; gap: 7px; }
    .irow a:hover { color: var(--gold); }
    .irow b { color: var(--gold); }
    .langs { display: inline-flex; align-items: center; gap: 8px; }
    .langs i { width: 1px; height: 12px; background: var(--line-strong); }
    .langs button { border: 0; background: none; color: var(--text-3); font: inherit; letter-spacing: .1em; cursor: pointer; padding: 2px; }
    .langs button.on { color: var(--ivory); }
    .top { position: sticky; top: 0; z-index: 1000; background: rgba(11, 28, 23, .88); backdrop-filter: blur(14px); border-bottom: 1px solid var(--line); }
    .bar { display: flex; align-items: center; gap: 26px; height: 76px; }
    .nav { display: flex; gap: 30px; }
    .nav a { font-size: 12px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: var(--text-2); padding: 6px 0; border-bottom: 1.5px solid transparent; }
    .nav a:hover, .nav a.on { color: var(--ivory); border-color: var(--action); }
    .menu { display: inline-flex; align-items: center; gap: 10px; height: 42px; padding: 0 18px; border-radius: 999px; border: 1px solid var(--line-strong); background: none; color: var(--text);
      font: inherit; font-size: 11.5px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; cursor: pointer; }
    .menu:hover { border-color: var(--ivory); }
    .overlay { position: fixed; inset: 0; z-index: 1500; background: rgba(7, 19, 15, .96); display: grid; place-items: center; animation: fade .25s ease; }
    @keyframes fade { from { opacity: 0; } }
    .big { display: flex; flex-direction: column; align-items: center; gap: 18px; }
    .big > a { font-family: var(--serif); font-weight: 300; font-size: clamp(36px, 6vw, 64px); color: var(--ivory); }
    .big > a:hover { color: var(--gold); font-style: italic; }
    .mcontact { display: flex; gap: 10px; margin-top: 24px; flex-wrap: wrap; justify-content: center; }
    main { min-height: calc(100vh - 112px); }
    .find { position: fixed; left: 24px; bottom: 24px; z-index: 900; padding-right: 22px; }
    .foot { margin-top: 110px; background: var(--ink-950); border-top: 1px solid var(--line); padding: 64px 0 30px; }
    .ftop { display: flex; justify-content: space-between; align-items: end; gap: 30px; padding-bottom: 40px; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
    .ftop h2 { font-size: clamp(30px, 4vw, 48px); max-width: 560px; }
    .fcta { display: flex; gap: 10px; flex-wrap: wrap; }
    .cols { display: grid; grid-template-columns: 2fr 1fr 1.3fr; gap: 30px; padding: 40px 0; }
    .links { display: flex; flex-direction: column; gap: 10px; color: var(--text-2); }
    .links .caps { color: var(--gold); margin-bottom: 4px; }
    .links a:hover { color: var(--ivory); }
    .legal { font-size: 12.5px; padding: 20px 0 64px; border-top: 1px solid var(--line); text-align: right; }
    @media (max-width: 760px) { .legal { text-align: center; padding-bottom: 80px; } }
    @media (max-width: 820px) {
      .irow { gap: 16px; justify-content: space-between; }
      .irow a:nth-child(2) { display: none; }
      .nav { display: none; }
      .bar { height: 64px; }
      .find { left: 50%; transform: translateX(-50%); bottom: 18px; }
      .cols { grid-template-columns: 1fr; }
    }
  `,
})
export class PublicLayout {
  protected i18n = inject(I18n);
  protected fav = inject(FavoritesService);
  protected contact = toSignal(inject(ApiService).contact());
  private router = inject(Router);
  /** The floating "find" pill is hidden where it would cover search results or the listing page. */
  protected showFind = toSignal(
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.findAllowed(this.router.url))),
    { initialValue: this.findAllowed(this.router.url) });
  private findAllowed(url: string) { return !url.startsWith('/kerko') && !url.startsWith('/prona/'); }
  protected menu = signal(false);
  protected year = new Date().getFullYear();
}
