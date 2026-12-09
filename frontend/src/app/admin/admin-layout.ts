import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { InquiryAlerts } from '../core/inquiry-alerts.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  template: `
    <div class="shell">
      <aside class="side">
        <a routerLink="/admin" class="brand"><app-logo [size]="17" /></a>
        <span class="tag">Admin</span>
        <nav>
          <a routerLink="/admin" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="home" />Paneli</a>
          <a routerLink="/admin/prona" routerLinkActive="on"><app-icon name="list" />Pronat</a>
          <a routerLink="/admin/kerkesat" routerLinkActive="on"><app-icon name="inbox" />Kërkesat @if (alerts.unread()) {<span class="badge">{{ alerts.unread() }}</span>}</a>
          <a routerLink="/admin/llogaria" routerLinkActive="on"><app-icon name="key" />Llogaria</a>
        </nav>
        <a class="btn btn-action btn-block newbtn" routerLink="/admin/prona/e-re"><app-icon name="plus" />Shto pronë<span class="knob"><app-icon name="arrow" [size]="15" /></span></a>
        @if (alerts.canNotify()) {
          <button class="notif" type="button" (click)="alerts.askPermission()"><app-icon name="inbox" [size]="16" />Aktivizo njoftimet për kërkesa të reja</button>
        }
        <div class="grow"></div>
        <a class="link" routerLink="/" target="_blank"><app-icon name="eye" [size]="16" />Shiko faqen</a>
        <button class="link" type="button" (click)="auth.logout()"><app-icon name="logout" [size]="16" />Dil ({{ auth.name() }})</button>
      </aside>
      <main class="content"><router-outlet /></main>
    </div>
  `,
  styles: `
    .shell { display: grid; grid-template-columns: 250px 1fr; min-height: 100vh; }
    .side { position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; gap: 6px; padding: 22px 16px; background: rgba(7,19,15,.75); border-right: 1px solid var(--line); }
    .brand { padding: 0 8px; }
    .tag { align-self: flex-start; margin: 6px 8px 16px; font-size: 11px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); }
    nav { display: flex; flex-direction: column; gap: 4px; }
    nav a { display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: 12px; font-weight: 600; color: var(--text-2); }
    nav a:hover { background: rgba(255,255,255,.05); color: var(--text); }
    nav a.on { background: rgba(194,84,48,.12); color: var(--gold); }
    .newbtn { margin-top: 18px; }
    .badge { margin-left: auto; min-width: 22px; height: 22px; padding: 0 7px; border-radius: 999px; background: var(--action); color: var(--action-ink); font-size: 12px; font-weight: 800; display: inline-grid; place-items: center; animation: pop .4s ease; }
    @keyframes pop { from { transform: scale(.4); } to { transform: scale(1); } }
    .notif { margin-top: 12px; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; border: 1px dashed rgba(214,178,110,.45); background: rgba(214,178,110,.06); color: var(--gold); font-weight: 600; font-size: 13px; text-align: left; cursor: pointer; }
    .notif:hover { background: rgba(214,178,110,.12); }
    .grow { flex: 1; }
    .link { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 0; background: none; color: var(--text-3); font-weight: 600; cursor: pointer; text-align: left; }
    .link:hover { color: var(--text); }
    .content { padding: 30px 34px 60px; min-width: 0; }
    @media (max-width: 860px) {
      .shell { grid-template-columns: 1fr; }
      .side { position: sticky; top: 0; z-index: 20; height: auto; display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 10px 8px; padding: 12px 14px; background: rgba(7,19,15,.96); backdrop-filter: blur(10px); border-right: 0; border-bottom: 1px solid var(--line); }
      .tag, .grow, a.link { display: none; }
      .brand { grid-column: 1; grid-row: 1; padding: 0; }
      .newbtn { grid-column: 2; grid-row: 1; margin: 0; width: auto; height: 40px; padding: 0 6px 0 14px; font-size: 12px; }
      .newbtn .knob { width: 28px; height: 28px; }
      .side > button.link { grid-column: 3; grid-row: 1; padding: 8px; font-size: 0; gap: 0; }
      nav { grid-column: 1 / -1; grid-row: 2; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
      nav a { position: relative; flex-direction: column; gap: 3px; padding: 8px 2px; font-size: 12px; text-align: center; }
      .badge { position: absolute; top: 2px; left: calc(50% + 6px); margin: 0; min-width: 18px; height: 18px; padding: 0 5px; font-size: 10.5px; }
      .notif { grid-column: 1 / -1; grid-row: 3; margin: 0; padding: 8px 12px; font-size: 12.5px; }
      .content { padding: 20px 14px 60px; }
    }
  `,
})
export class AdminLayout implements OnInit, OnDestroy {
  protected auth = inject(AuthService);
  protected alerts = inject(InquiryAlerts);
  ngOnInit() { this.alerts.start(); }
  ngOnDestroy() { this.alerts.stop(); }
}
