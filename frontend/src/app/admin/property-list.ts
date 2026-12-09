import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ApiService } from '../core/api.service';
import { I18n, TPipe } from '../core/i18n';
import { EurPipe } from '../core/format';
import { AdminPropertyRow, STATUSES } from '../core/models';
import { Icon } from '../shared/icon';
import { SelectComponent, SelectOption } from '../shared/select';

@Component({
  selector: 'app-admin-properties',
  imports: [SelectComponent, RouterLink, FormsModule, DatePipe, TPipe, EurPipe, Icon],
  template: `
    <div class="row top">
      <h1>Pronat</h1><div class="grow"></div>
      <a class="btn btn-action" routerLink="/admin/prona/e-re"><app-icon name="plus" />Shto pronë<span class="knob"><app-icon name="arrow" [size]="15" /></span></a>
    </div>
    <div class="row filters">
      <input class="input q" [(ngModel)]="q" (keyup.enter)="load(1)" placeholder="Kërko sipas titullit, qytetit, lagjes…" />
      <app-select class="st" [(ngModel)]="status" (ngModelChange)="load(1)" [options]="statusOptions" ariaLabel="Statusi" />
    </div>
    <div class="card tablewrap">
      <table>
        <thead><tr><th></th><th>Prona</th><th>Statusi</th><th>Çmimi</th><th>Foto</th><th>Kërkesa</th><th>Ndryshuar</th><th></th></tr></thead>
        <tbody>
          @for (r of rows(); track r.id) {
            <tr>
              <td><div class="thumb">@if (r.coverImage) { <img [src]="r.coverImage" alt="" /> }</div></td>
              <td>
                <a class="title" [routerLink]="['/admin/prona', r.id]">{{ r.title }}</a>
                <div class="faint small">{{ 'type.' + r.propertyType | t }} · {{ 'lt.' + r.listingType | t }} · {{ r.neighborhood ? r.neighborhood + ', ' : '' }}{{ r.city }}
                  @if (r.isVerified) { · <span class="ok">✓ verifikuar</span> } @if (r.isFeatured) { · <span class="feat">★ e zgjedhur</span> }</div>
              </td>
              <td><span class="status" [attr.data-s]="r.status">{{ 'status.' + r.status | t }}</span></td>
              <td class="nowrap">{{ r.price | eur }}</td>
              <td>{{ r.imageCount }}</td>
              <td>@if (r.openInquiries) { <span class="badge badge-new">{{ r.openInquiries }}</span> } @else { <span class="faint">0</span> }</td>
              <td class="faint small nowrap">{{ r.updatedAt | date: 'd MMM yyyy' }}</td>
              <td class="nowrap"><div class="actions">
                <a class="btn btn-sm icon-btn" [routerLink]="['/admin/prona', r.id]" aria-label="Ndrysho"><app-icon name="edit" [size]="16" /></a>
                @if (r.status !== 'Draft') { <a class="btn btn-sm icon-btn" [routerLink]="['/prona', r.slug]" target="_blank" aria-label="Shiko"><app-icon name="eye" [size]="16" /></a> }
              </div></td>
            </tr>
          } @empty { <tr><td colspan="8" class="empty muted">{{ loading() ? 'Duke ngarkuar…' : 'Asnjë pronë. Shto të parën!' }}</td></tr> }
        </tbody>
      </table>
    </div>
    @if (total() > rows().length || page() > 1) {
      <div class="row pager">
        <button class="btn btn-sm" [disabled]="page() <= 1" (click)="load(page() - 1)"><app-icon name="chevL" [size]="15" /></button>
        <span class="muted">Faqja {{ page() }} nga {{ pages() }}</span>
        <button class="btn btn-sm" [disabled]="page() >= pages()" (click)="load(page() + 1)"><app-icon name="chevR" [size]="15" /></button>
      </div>
    }
  `,
  styles: `
    .top { margin-bottom: 18px; flex-wrap: wrap; } h1 { font-size: 28px; }
    @media (max-width: 860px) { .top .btn-action { display: none; } }
    .filters { margin-bottom: 14px; gap: 10px; } .q { max-width: 380px; } .st { width: 220px; }
    .tablewrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; font-size: 11.5px; letter-spacing: .08em; text-transform: uppercase; color: var(--text-3); padding: 14px 12px; border-bottom: 1px solid var(--line); }
    td { padding: 10px 12px; border-bottom: 1px solid var(--line); vertical-align: middle; }
    tr:last-child td { border-bottom: 0; }
    .thumb { width: 64px; height: 48px; border-radius: 8px; overflow: hidden; background: var(--ink-800); }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .title { font-weight: 700; } .title:hover { color: var(--gold); }
    .small { font-size: 12.5px; } .nowrap { white-space: nowrap; }
    .ok { color: var(--good); } .feat { color: var(--gold); }
    .status { font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: rgba(255,255,255,.08); }
    .status[data-s=Active] { background: rgba(52,211,153,.16); color: #6ee7b7; }
    .status[data-s=Draft] { background: rgba(148,163,184,.16); color: #cbd5e1; }
    .status[data-s=Reserved] { background: rgba(194,84,48,.16); color: var(--gold); }
    .status[data-s=Sold], .status[data-s=Rented] { background: rgba(96,165,250,.16); color: #93c5fd; }
    .actions { display: flex; gap: 6px; }
    .empty { text-align: center; padding: 40px; }
    .pager { justify-content: center; margin-top: 16px; }
  `,
})
export class AdminPropertyList {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  protected statuses = STATUSES;
  private i18n = inject(I18n);
  protected statusOptions: SelectOption[] = [
    { value: '', label: 'Të gjitha statuset' },
    ...STATUSES.map((s) => ({ value: s, label: this.i18n.t('status.' + s) })),
  ];
  protected rows = signal<AdminPropertyRow[]>([]);
  protected total = signal(0);
  protected page = signal(1);
  protected pages = () => Math.max(1, Math.ceil(this.total() / 20));
  protected loading = signal(true);
  protected q = '';
  protected status = this.route.snapshot.queryParamMap.get('status') ?? '';

  constructor() { this.load(1); }

  load(page: number) {
    this.loading.set(true);
    this.router.navigate([], { queryParams: { status: this.status || null }, replaceUrl: true });
    this.api.adminProperties({ q: this.q || undefined, status: this.status || undefined, page, pageSize: 20 }).subscribe((r) => {
      this.rows.set(r.items); this.total.set(r.total); this.page.set(r.page); this.loading.set(false);
    });
  }
}
