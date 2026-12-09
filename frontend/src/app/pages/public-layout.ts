import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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
    <header class="top">
      <div class="container bar">
        <a routerLink="/" class="brand" aria-label="DUO PRIME"><app-logo [size]="19" /></a>
        <nav class="nav" [class.open]="menu()">
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Sale' }" routerLinkActive="on" (click)="menu.set(false)">{{ 'nav.buy' | t }}</a>
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Rent' }" (click)="menu.set(false)">{{ 'nav.rent' | t }}</a>
          <a routerLink="/kontakt" routerLinkActive="on" (click)="menu.set(false)">{{ 'nav.contact' | t }}</a>
        </nav>
        <div class="grow"></div>
        <div class="lang" role="group" aria-label="Language">
          <button type="button" [class.on]="i18n.lang() === 'sq'" (click)="i18n.set('sq')">SQ</button>
          <button type="button" [class.on]="i18n.lang() === 'en'" (click)="i18n.set('en')">EN</button>
        </div>
        <a routerLink="/te-ruajturat" class="btn btn-sm saved" [attr.aria-label]="'nav.saved' | t">
          <app-icon name="heart" [size]="16" /><span class="hide-sm">{{ 'nav.saved' | t }}</span>
          @if (fav.count()) { <span class="num">{{ fav.count() }}</span> }
        </a>
        @if (contact()?.whatsApp; as wa) {
          <a class="btn btn-sm btn-wa hide-sm" [href]="'https://wa.me/' + wa" target="_blank" rel="noopener"><app-icon name="wa" [size]="16" />WhatsApp</a>
        }
        <button class="btn icon-btn btn-ghost burger" type="button" (click)="menu.set(!menu())" aria-label="Menu"><app-icon [name]="menu() ? 'close' : 'list'" /></button>
      </div>
    </header>

    <main><router-outlet /></main>

    <footer class="foot">
      <div class="container cols">
        <div>
          <app-logo [size]="18" />
          <p class="muted tag">{{ 'footer.tag' | t }}</p>
        </div>
        <div class="links">
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Sale' }">{{ 'nav.buy' | t }}</a>
          <a routerLink="/kerko" [queryParams]="{ listingType: 'Rent' }">{{ 'nav.rent' | t }}</a>
          <a routerLink="/te-ruajturat">{{ 'nav.saved' | t }}</a>
          <a routerLink="/kontakt">{{ 'nav.contact' | t }}</a>
        </div>
        @if (contact(); as c) {
          <div class="links">
            <a [href]="'tel:' + c.phone"><app-icon name="phone" [size]="15" /> {{ c.phone }}</a>
            <a [href]="'mailto:' + c.email"><app-icon name="mail" [size]="15" /> {{ c.email }}</a>
            <span class="faint"><app-icon name="pin" [size]="15" /> {{ c.address }}</span>
          </div>
        }
      </div>
      <div class="container legal faint">© {{ year }} {{ contact()?.companyName ?? 'DUO PRIME SH.P.K' }}. {{ 'footer.rights' | t }}</div>
    </footer>
  `,
  styles: `
    .top { position: sticky; top: 0; z-index: 1000; background: rgba(7, 22, 49, .82); backdrop-filter: blur(14px); border-bottom: 1px solid var(--line); }
    .bar { display: flex; align-items: center; gap: 22px; height: 70px; }
    .nav { display: flex; gap: 6px; }
    .nav a { padding: 8px 14px; border-radius: 999px; font-weight: 600; color: var(--text-2); }
    .nav a:hover, .nav a.on { color: var(--text); background: rgba(255,255,255,.06); }
    .lang { display: inline-flex; border: 1px solid var(--line-strong); border-radius: 999px; padding: 3px; }
    .lang button { border: 0; background: none; padding: 5px 10px; border-radius: 999px; font-weight: 700; font-size: 12px; color: var(--text-2); cursor: pointer; }
    .lang button.on { background: var(--text); color: var(--navy-900); }
    .saved { position: relative; }
    .num { background: var(--action); color: var(--action-ink); border-radius: 999px; font-size: 11px; padding: 1px 7px; font-weight: 800; }
    .burger { display: none; }
    main { min-height: calc(100vh - 70px); }
    .foot { margin-top: 90px; border-top: 1px solid var(--line); background: rgba(5, 15, 36, .6); padding: 40px 0 26px; }
    .cols { display: grid; grid-template-columns: 2fr 1fr 1.4fr; gap: 30px; }
    .tag { margin-top: 12px; }
    .links { display: flex; flex-direction: column; gap: 10px; color: var(--text-2); }
    .links a, .links span { display: inline-flex; align-items: center; gap: 8px; }
    .links a:hover { color: var(--text); }
    .legal { margin-top: 30px; font-size: 13px; }
    @media (max-width: 820px) {
      .bar { gap: 10px; }
      .hide-sm { display: none !important; }
      .burger { display: inline-flex; }
      .nav { display: none; position: absolute; top: 70px; left: 0; right: 0; flex-direction: column; padding: 12px 20px 20px; background: var(--navy-900); border-bottom: 1px solid var(--line); }
      .nav.open { display: flex; }
      .cols { grid-template-columns: 1fr; }
    }
  `,
})
export class PublicLayout {
  protected i18n = inject(I18n);
  protected fav = inject(FavoritesService);
  protected contact = toSignal(inject(ApiService).contact());
  protected menu = signal(false);
  protected year = new Date().getFullYear();
}
