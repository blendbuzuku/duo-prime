import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { ApiService } from '../core/api.service';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, DatePipe, Icon],
  template: `
    <h1 class="h">Mirë se erdhe 👋</h1>
    @if (d(); as d) {
      <div class="kpis">
        <a class="card kpi" routerLink="/admin/prona" [queryParams]="{ status: 'Active' }"><b>{{ d.active }}</b><span>Prona aktive</span></a>
        <a class="card kpi" routerLink="/admin/prona" [queryParams]="{ status: 'Draft' }"><b>{{ d.drafts }}</b><span>Draft (jo publike)</span></a>
        <a class="card kpi" routerLink="/admin/prona" [queryParams]="{ status: 'Sold' }"><b>{{ d.soldOrRented }}</b><span>Të shitura / me qira</span></a>
        <a class="card kpi hot" routerLink="/admin/kerkesat"><b>{{ d.openInquiries }}</b><span>Kërkesa të hapura</span></a>
      </div>
      <div class="card panel">
        <div class="row head"><h2>Kërkesat e fundit</h2><div class="grow"></div><a class="btn btn-sm" routerLink="/admin/kerkesat">Të gjitha <app-icon name="arrow" [size]="15" /></a></div>
        @for (i of d.latestInquiries; track i.id) {
          <div class="inq" [class.done]="i.isHandled">
            <span class="badge" [class]="i.type === 'Viewing' ? 'badge badge-new' : 'badge badge-neutral'">{{ i.type === 'Viewing' ? 'Shikim' : 'Pyetje' }}</span>
            <div class="grow">
              <b>{{ i.name }}</b> · <a [href]="'tel:' + i.phone">{{ i.phone }}</a>
              <div class="faint small">{{ i.propertyTitle ?? 'Kontakt i përgjithshëm' }} · {{ i.createdAt | date: 'd MMM, HH:mm' }}</div>
            </div>
          </div>
        } @empty { <p class="muted">Ende asnjë kërkesë.</p> }
      </div>
    }
  `,
  styles: `
    .h { font-size: 28px; margin-bottom: 22px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 22px; }
    .kpi { padding: 20px; display: flex; flex-direction: column; transition: border-color .2s; }
    .kpi:hover { border-color: var(--text-3); }
    .kpi b { font-size: 34px; font-weight: 800; }
    .kpi span { color: var(--text-2); font-size: 13.5px; }
    .kpi.hot { border-color: rgba(255,178,30,.5); } .kpi.hot b { color: var(--action); }
    .head { margin-bottom: 10px; } h2 { font-size: 18px; }
    .inq { display: flex; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line); }
    .inq.done { opacity: .55; }
    .small { font-size: 12.5px; }
    @media (max-width: 860px) { .kpis { grid-template-columns: 1fr 1fr; } }
  `,
})
export class AdminDashboard { protected d = toSignal(inject(ApiService).dashboard()); }
