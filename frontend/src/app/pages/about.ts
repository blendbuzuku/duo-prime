import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { TPipe } from '../core/i18n';
import { NumPipe } from '../core/format';
import { Icon } from '../shared/icon';
import { MeetOwner } from '../shared/meet-owner';

@Component({
  selector: 'app-about',
  imports: [RouterLink, TPipe, NumPipe, Icon, MeetOwner],
  template: `
    <!-- Intro -->
    <section class="container intro">
      <span class="caps kicker">{{ 'nav.about' | t }}</span>
      <h1>{{ 'about.title' | t }}</h1>
      <p class="lead">{{ 'about.lead' | t }}</p>
      @if (stats(); as s) {
        <div class="nums">
          <div><b class="serif">{{ s.activeListings | num }}</b><span class="caps">{{ 'stats.listings' | t }}</span></div>
          <div><b class="serif">{{ s.verifiedPercent }}%</b><span class="caps">{{ 'stats.verified' | t }}</span></div>
          <div><b class="serif gold">€0</b><span class="caps">{{ 'stats.fees' | t }}</span></div>
        </div>
      }
    </section>

    <!-- Owner -->
    <section class="container block"><app-meet-owner [contact]="contact()" [showMore]="false" /></section>

    <!-- Story (light section) -->
    <section class="light">
      <div class="container story">
        <h2>{{ 'about.storyT' | t }}</h2>
        <div>
          <p>{{ 'about.story1' | t }}</p>
          <p>{{ 'about.story2' | t }}</p>
        </div>
      </div>
    </section>

    <!-- How we work -->
    <section class="container block">
      <div class="shead">
        <h2>{{ 'about.howT' | t }}</h2>
        <p class="muted">{{ 'about.howSub' | t }}</p>
      </div>
      <ol class="steps">
        @for (n of [1, 2, 3, 4]; track n) {
          <li>
            <span class="num serif">0{{ n }}</span>
            <h3 class="serif">{{ 'about.s' + n + '.t' | t }}</h3>
            <p class="muted">{{ 'about.s' + n + '.d' | t }}</p>
          </li>
        }
      </ol>
    </section>

    <!-- Values -->
    <section class="container block">
      <h2 class="vt">{{ 'about.valuesT' | t }}</h2>
      <div class="values">
        @for (w of why; track w.n) {
          <div class="v">
            <span class="ring-icon"><app-icon [name]="w.icon" [size]="20" /></span>
            <h3 class="serif">{{ 'why.' + w.n + '.t' | t }}</h3>
            <p class="muted">{{ 'why.' + w.n + '.d' | t }}</p>
          </div>
        }
      </div>
    </section>

    <!-- Call to action -->
    <section class="container block">
      <div class="cta">
        <div>
          <h2>{{ 'about.ctaT' | t }}</h2>
          <p class="muted">{{ 'about.ctaP' | t }}</p>
        </div>
        <a class="btn btn-action btn-lg" routerLink="/kontakt">{{ 'sell.btn' | t }}<span class="knob"><app-icon name="arrow" [size]="16" /></span></a>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; padding-bottom: 100px; }
    .intro { padding: 80px 0 10px; max-width: 900px; text-align: center; display: flex; flex-direction: column; align-items: center; }
    .kicker { color: var(--gold); }
    h1 { font-size: clamp(38px, 5.4vw, 68px); margin: 16px 0 22px; line-height: 1.05; }
    .lead { font-size: clamp(16px, 1.5vw, 18.5px); color: var(--text-2); line-height: 1.65; max-width: 720px; }
    .nums { display: flex; gap: 60px; margin-top: 44px; padding-top: 30px; border-top: 1px solid var(--line); }
    .nums div { display: flex; flex-direction: column; gap: 6px; }
    .nums b { font-size: 40px; font-weight: 300; color: var(--ivory); }
    .nums b.gold { color: var(--gold); }
    .block { margin-top: 110px; }
    .light { margin-top: 110px; background: var(--ivory); color: var(--ink-900); padding: 90px 0; }
    .light h2 { color: var(--ink-900); }
    .story { display: grid; grid-template-columns: 0.8fr 1.2fr; gap: 60px; }
    .story h2 { font-size: clamp(30px, 3.6vw, 44px); }
    .story p { font-size: 17px; line-height: 1.7; color: #33443b; }
    .story p + p { margin-top: 16px; }
    .shead { display: flex; justify-content: space-between; align-items: end; gap: 20px; margin-bottom: 34px; flex-wrap: wrap; }
    .shead h2, .vt { font-size: clamp(30px, 3.6vw, 44px); }
    .vt { margin-bottom: 34px; }
    .steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
    .steps li { padding: 28px 24px; border: 1px solid var(--line); border-radius: 4px; background: var(--ink-850); position: relative; }
    .num { display: block; font-size: 44px; font-weight: 300; color: var(--action); line-height: 1; margin-bottom: 22px; }
    .steps h3, .v h3 { font-size: 22px; font-weight: 400; color: var(--ivory); margin-bottom: 8px; }
    .steps p, .v p { font-size: 14.5px; }
    .values { display: grid; grid-template-columns: repeat(4, 1fr); gap: 34px; }
    .v .ring-icon { margin-bottom: 18px; }
    .cta { display: flex; align-items: center; justify-content: space-between; gap: 30px; padding: 46px 50px; border-radius: 4px;
      background: linear-gradient(135deg, var(--ink-800), var(--ink-850)); border: 1px solid var(--line-strong); }
    .cta h2 { font-size: clamp(26px, 3vw, 36px); margin-bottom: 8px; }
    @media (max-width: 1000px) {
      .steps, .values { grid-template-columns: 1fr 1fr; }
      .story { grid-template-columns: 1fr; gap: 24px; }
    }
    @media (max-width: 640px) {
      .intro { padding-top: 50px; }
      .nums { gap: 26px; }
      .nums b { font-size: 30px; }
      .block, .light { margin-top: 70px; }
      .light { padding: 60px 0; }
      .steps, .values { grid-template-columns: 1fr; }
      .cta { flex-direction: column; align-items: stretch; padding: 30px 22px; }
    }
  `,
})
export class AboutPage {
  private api = inject(ApiService);
  protected contact = toSignal(this.api.contact().pipe(catchError(() => of(null))));
  protected stats = toSignal(this.api.stats().pipe(catchError(() => of(null))));
  protected why = [{ n: 1, icon: 'shield' }, { n: 2, icon: 'doc' }, { n: 3, icon: 'sparkle' }, { n: 4, icon: 'wa' }];
}
