import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService } from '../core/api.service';
import { TPipe } from '../core/i18n';
import { Icon } from '../shared/icon';
import { InquiryForm } from '../shared/inquiry-form';

@Component({
  selector: 'app-contact',
  imports: [TPipe, Icon, InquiryForm],
  template: `
    <div class="container wrap">
      <div>
        <span class="eyebrow">DUO PRIME SH.P.K.</span>
        <h1>{{ 'contact.title' | t }}</h1>
        <p class="muted lead">{{ 'contact.sub' | t }}</p>
        @if (c(); as c) {
          <div class="ways">
            <a class="btn btn-wa btn-lg" [href]="'https://wa.me/' + c.whatsApp" target="_blank" rel="noopener"><app-icon name="wa" [size]="20" />WhatsApp</a>
            <a class="btn btn-lg" [href]="'tel:' + c.phone"><app-icon name="phone" />{{ c.phone }}</a>
            <a class="btn btn-lg" [href]="'mailto:' + c.email"><app-icon name="mail" />{{ c.email }}</a>
          </div>
          <p class="faint addr"><app-icon name="pin" [size]="16" /> {{ c.address }}</p>
        }
      </div>
      <div class="card panel"><app-inquiry-form type="Contact" /></div>
    </div>
  `,
  styles: `
    .wrap { display: grid; grid-template-columns: 1.1fr 1fr; gap: 40px; margin-top: 60px; align-items: start; }
    h1 { font-size: clamp(34px, 5vw, 54px); margin: 10px 0 14px; }
    .lead { font-size: 17px; max-width: 480px; }
    .ways { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin-top: 26px; }
    .addr { display: flex; gap: 6px; align-items: center; margin-top: 18px; }
    @media (max-width: 860px) { .wrap { grid-template-columns: 1fr; margin-top: 30px; } }
  `,
})
export class ContactPage { protected c = toSignal(inject(ApiService).contact()); }
