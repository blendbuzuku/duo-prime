import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContactInfo } from '../core/models';
import { TPipe } from '../core/i18n';
import { Icon } from './icon';

/** "Meet the owner": the owner's photo, a personal note and direct contact. */
@Component({
  selector: 'app-meet-owner',
  imports: [RouterLink, TPipe, Icon],
  template: `
    @if (c(); as c) {
      <div class="mo">
        <figure class="photo">
          <img [src]="c.ownerPhoto" [alt]="c.ownerName || ('owner.role' | t)" loading="lazy" />
          <figcaption>
            @if (c.ownerName) { <b class="serif">{{ c.ownerName }}</b> }
            <span class="caps">{{ 'owner.role' | t }}</span>
          </figcaption>
        </figure>
        <div class="text">
          <span class="caps kicker">{{ 'owner.kicker' | t }}</span>
          <h2>{{ 'owner.title' | t }}</h2>
          <blockquote class="serif">“{{ 'owner.quote' | t }}”</blockquote>
          <ul class="points">
            @for (n of [1, 2, 3]; track n) {
              <li>
                <span class="ring-icon"><app-icon [name]="icons[n - 1]" [size]="18" /></span>
                <div><b>{{ 'owner.p' + n + '.t' | t }}</b><p class="muted">{{ 'owner.p' + n + '.d' | t }}</p></div>
              </li>
            }
          </ul>
          <div class="cta">
            <a class="btn btn-wa btn-lg" [href]="'https://wa.me/' + c.whatsApp" target="_blank" rel="noopener"><app-icon name="wa" [size]="18" />{{ 'owner.wa' | t }}</a>
            <a class="btn btn-outline btn-lg" [href]="'tel:' + c.phone"><app-icon name="phone" [size]="17" />{{ c.phone }}</a>
            @if (showMore()) { <a class="link-u more" routerLink="/rreth-nesh">{{ 'owner.more' | t }}</a> }
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .mo { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 70px; align-items: center; }
    .photo { position: relative; margin: 0; aspect-ratio: 4 / 5; overflow: hidden; border-radius: 4px; background: var(--ink-800); }
    .photo::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 55%, rgba(7,19,15,.85)); }
    .photo img { width: 100%; height: 100%; object-fit: cover; object-position: 62% 30%; }
    figcaption { position: absolute; z-index: 1; left: 24px; right: 24px; bottom: 22px; display: flex; flex-direction: column; gap: 4px; }
    figcaption b { font-size: 28px; font-weight: 400; color: var(--ivory); }
    figcaption .caps { color: var(--gold); }
    .kicker { color: var(--gold); }
    h2 { font-size: clamp(30px, 3.8vw, 46px); margin: 14px 0 22px; }
    blockquote { margin: 0 0 30px; padding-left: 22px; border-left: 2px solid var(--action); font-size: clamp(19px, 1.8vw, 23px);
      font-style: italic; font-weight: 300; line-height: 1.45; color: var(--ivory); }
    .points { list-style: none; margin: 0 0 32px; padding: 0; display: grid; gap: 18px; }
    .points li { display: flex; gap: 16px; align-items: flex-start; }
    .points .ring-icon { width: 40px; height: 40px; }
    .points b { display: block; font-size: 15.5px; margin-bottom: 2px; }
    .points p { font-size: 14px; }
    .cta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
    .more { margin-left: 8px; }
    @media (max-width: 900px) {
      .mo { grid-template-columns: 1fr; gap: 34px; }
      .photo { aspect-ratio: 1 / 1; }
      .cta .btn { flex: 1 1 100%; }
      .more { margin: 6px auto 0; }
    }
  `,
})
export class MeetOwner {
  readonly c = input<ContactInfo | null | undefined>(null, { alias: 'contact' });
  readonly showMore = input(true);
  protected icons = ['home', 'doc', 'wa'];
}
