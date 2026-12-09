import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KosovoDatePipe } from '../core/format';
import { ApiService } from '../core/api.service';
import { InquiryAlerts } from '../core/inquiry-alerts.service';
import { Inquiry } from '../core/models';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-inquiries',
  imports: [RouterLink, KosovoDatePipe, Icon],
  template: `
    <div class="row top">
      <h1>Kërkesat</h1><div class="grow"></div>
      <div class="seg">
        <button type="button" [class.on]="filter() === false" (click)="setFilter(false)">Të hapura</button>
        <button type="button" [class.on]="filter() === true" (click)="setFilter(true)">Të kryera</button>
        <button type="button" [class.on]="filter() === undefined" (click)="setFilter(undefined)">Të gjitha</button>
      </div>
    </div>
    <div class="list">
      @for (i of items(); track i.id) {
        <div class="card item" [class.done]="i.isHandled">
          <div class="row">
            <span [class]="i.type === 'Viewing' ? 'badge badge-new' : 'badge badge-neutral'">
              <app-icon [name]="i.type === 'Viewing' ? 'calendar' : 'mail'" [size]="13" />{{ i.type === 'Viewing' ? 'Termin për ta parë pronën' : 'Pyetje' }}</span>
            <span class="faint small">{{ i.createdAt | kdate: 'year' }}</span>
            <div class="grow"></div>
            <button class="btn btn-sm" type="button" (click)="toggle(i)"><app-icon name="check" [size]="15" />{{ i.isHandled ? 'Rihap' : 'Shëno si të kryer' }}</button>
            <button class="btn btn-sm icon-btn btn-danger" type="button" (click)="remove(i)" aria-label="Fshi"><app-icon name="trash" [size]="15" /></button>
          </div>
          <div class="who"><b>{{ i.name }}</b>
            <a class="btn btn-sm" [href]="'tel:' + i.phone"><app-icon name="phone" [size]="14" />{{ i.phone }}</a>
            <a class="btn btn-sm btn-wa" [href]="'https://wa.me/' + waNumber(i.phone)" target="_blank" rel="noopener"><app-icon name="wa" [size]="14" />WhatsApp</a>
            @if (i.email) { <a class="btn btn-sm" [href]="'mailto:' + i.email"><app-icon name="mail" [size]="14" />{{ i.email }}</a> }
          </div>
          @if (i.preferredDate) { <p class="when"><app-icon name="calendar" [size]="14" /> Termini për ta parë pronën: <b>{{ i.preferredDate | kdate: 'weekday' }}</b></p> }
          @if (i.message) { <p class="msg">{{ i.message }}</p> }
          @if (i.propertyTitle) { <a class="prop" [routerLink]="['/admin/prona', i.propertyId]"><app-icon name="home" [size]="14" /> {{ i.propertyTitle }}</a> }
        </div>
      } @empty { <div class="card panel muted">Asnjë kërkesë këtu.</div> }
    </div>
    @if (total() > items().length) { <button class="btn btn-block more" type="button" (click)="more()">Shfaq më shumë</button> }
  `,
  styles: `
    .top { margin-bottom: 18px; } h1 { font-size: 28px; }
    .seg { display: inline-flex; border: 1px solid var(--line-strong); border-radius: 999px; padding: 3px; }
    .seg button { border: 0; background: none; padding: 7px 14px; border-radius: 999px; font-weight: 700; font-size: 13px; color: var(--text-2); cursor: pointer; }
    .seg button.on { background: var(--text); color: var(--ink-900); }
    .list { display: flex; flex-direction: column; gap: 12px; }
    .item { padding: 18px 20px; display: flex; flex-direction: column; gap: 10px; }
    .item.done { opacity: .6; }
    .who { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; } .who b { font-size: 17px; margin-right: 6px; }
    .when, .prop { display: flex; align-items: center; gap: 6px; color: var(--text-2); font-size: 14px; }
    .prop:hover { color: var(--gold); }
    .msg { background: rgba(255,255,255,.04); border-radius: 12px; padding: 12px 14px; white-space: pre-line; }
    .small { font-size: 12.5px; } .more { margin-top: 14px; }
    .top, .item > .row { flex-wrap: wrap; }
    .who a { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
    @media (max-width: 600px) {
      .top .grow { display: none; } .seg { width: 100%; } .seg button { flex: 1; padding: 8px 6px; }
      .item { padding: 16px; } .item > .row .btn:not(.icon-btn) { flex: 1; }
      .who a { text-transform: none; letter-spacing: 0; }
    }
  `,
})
export class AdminInquiries {
  private api = inject(ApiService);
  private alerts = inject(InquiryAlerts);
  protected items = signal<Inquiry[]>([]);
  protected total = signal(0);
  protected filter = signal<boolean | undefined>(false);
  private page = 1;

  constructor() { this.load(); }

  setFilter(v: boolean | undefined) { this.filter.set(v); this.page = 1; this.load(); }
  load() { this.api.inquiries(this.filter(), this.page).subscribe((r) => { this.items.set(this.page === 1 ? r.items : [...this.items(), ...r.items]); this.total.set(r.total); }); }
  more() { this.page++; this.load(); }

  toggle(i: Inquiry) {
    this.api.setInquiryHandled(i.id, !i.isHandled).subscribe(() => {
      if (this.filter() === undefined) this.items.update((x) => x.map((y) => (y.id === i.id ? { ...y, isHandled: !y.isHandled } : y)));
      else { this.items.update((x) => x.filter((y) => y.id !== i.id)); this.total.update((t) => t - 1); }
      this.alerts.refresh();
    });
  }

  remove(i: Inquiry) {
    if (!confirm(`Ta fshij kërkesën nga ${i.name}?`)) return;
    this.api.deleteInquiry(i.id).subscribe(() => { this.items.update((x) => x.filter((y) => y.id !== i.id)); this.total.update((t) => t - 1); this.alerts.refresh(); });
  }

  /** Turns a local Kosovo number (044…) into WhatsApp format (38344…). */
  waNumber(phone: string) {
    let d = phone.replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    else if (d.startsWith('0')) d = '383' + d.slice(1);
    return d;
  }
}
