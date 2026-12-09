import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { I18n, TPipe } from '../core/i18n';
import { InquiryType } from '../core/models';
import { Icon } from './icon';
import { KosovoDatePipe, weekdayShort } from '../core/format';

@Component({
  selector: 'app-inquiry-form',
  imports: [FormsModule, TPipe, Icon, KosovoDatePipe],
  template: `
    @if (sent(); as s) {
      <div class="sent">
        <div class="sh"><span class="tick"><app-icon name="check" [size]="15" /></span><b>{{ 'form.sentTitle' | t }}</b></div>
        <div class="bubble">
          <small>{{ 'form.yourMsg' | t }} · {{ s.at | kdate }}</small>
          <p>{{ s.message || ('form.noMsg' | t) }}</p>
          <span class="who">{{ s.name }} · {{ s.phone }}</span>
        </div>
        <p class="next">{{ 'form.sentNext' | t }}@if (s.email) { {{ 'form.copySent' | t }} <b>{{ s.email }}</b>.}</p>
        <button type="button" class="again" (click)="again()"><app-icon name="plus" [size]="14" />{{ 'form.again' | t }}</button>
      </div>
    } @else {
      <form (ngSubmit)="submit()" class="form" #f="ngForm">
        @if (type() === 'Viewing') {
          <p class="hint">{{ 'p.bookHint' | t }}</p>
          <div class="days" role="radiogroup" [attr.aria-label]="'form.date' | t">
            @for (d of days; track d.iso) {
              <button type="button" role="radio" [attr.aria-checked]="day() === d.iso" [class.on]="day() === d.iso" (click)="day.set(d.iso)">
                <small>{{ wd(d.date) }}</small><b>{{ d.dd }}</b>
              </button>
            }
          </div>
          <div class="times">
            @for (h of hours; track h) {
              <button type="button" class="chip" [class.on]="time() === h" (click)="time.set(h)">{{ h }}</button>
            }
          </div>
        }
        <div class="two">
          <input class="input" name="name" [(ngModel)]="name" (ngModelChange)="saveDraft()" required minlength="2" maxlength="120" [placeholder]="'form.name' | t" autocomplete="name" />
          <input class="input" name="phone" [(ngModel)]="phone" (ngModelChange)="saveDraft()" required minlength="6" maxlength="40" type="tel" [placeholder]="'form.phone' | t" autocomplete="tel" />
        </div>
        <input class="input" name="email" [(ngModel)]="email" (ngModelChange)="saveDraft()" type="email" maxlength="160" [placeholder]="'form.emailCopy' | t" autocomplete="email" />
        @if (type() !== 'Viewing' || showMessage()) {
          <textarea class="input" name="message" [(ngModel)]="message" (ngModelChange)="saveDraft()" maxlength="2000" [placeholder]="'form.message' | t"></textarea>
        }
        <!-- Honeypot: hidden from people, bots fill it in -->
        <input class="hp" name="website" [(ngModel)]="website" tabindex="-1" autocomplete="off" aria-hidden="true" />
        @if (error()) { <div class="err-box">{{ error() }}</div> }
        <button class="btn btn-action btn-block" type="submit" [disabled]="sending()">
          {{ sending() ? ('form.sending' | t) : buttonText() }}<span class="knob"><app-icon name="arrow" [size]="16" /></span>
        </button>
      </form>
    }
  `,
  styles: `
    .hint { margin: 2px 0 -2px; font-size: 13.5px; color: var(--text-2); }
    .form { display: flex; flex-direction: column; gap: 10px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .days { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
    .days button { border: 1px solid var(--line-strong); background: rgba(255,255,255,.03); border-radius: 12px; padding: 6px 0; cursor: pointer; color: var(--text); display: flex; flex-direction: column; align-items: center; }
    .days small { font-size: 11px; color: var(--text-3); font-weight: 700; text-transform: uppercase; }
    .days b { font-size: 16px; }
    .days button.on { border-color: var(--action); background: rgba(194,84,48,.14); }
    .days button.on small { color: var(--gold); }
    .times { display: flex; gap: 6px; flex-wrap: wrap; }
    .times .chip { height: 32px; padding: 0 12px; }
    .times .chip.on { background: var(--action); color: var(--action-ink); border-color: var(--action); }
    .sent { display: flex; flex-direction: column; gap: 12px; }
    .sh { display: flex; align-items: center; gap: 10px; }
    .sh b { font-size: 15px; }
    .tick { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: rgba(52,211,153,.16); color: #6ee7b7; }
    .bubble { align-self: flex-end; max-width: 94%; background: rgba(194,84,48,.14); border: 1px solid rgba(194,84,48,.35); border-radius: 16px 16px 4px 16px; padding: 10px 14px; }
    .bubble small { display: block; font-size: 11.5px; color: var(--text-3); margin-bottom: 4px; }
    .bubble p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
    .bubble .who { display: block; margin-top: 6px; font-size: 12px; color: var(--text-2); }
    .next { margin: 0; font-size: 13.5px; color: var(--text-2); }
    .again { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; padding: 0; color: var(--gold); font-weight: 700; font-size: 13.5px; cursor: pointer; }
    .again:hover { text-decoration: underline; }
    .hp { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
    @media (max-width: 420px) { .two { grid-template-columns: 1fr; } }
  `,
})
export class InquiryForm implements OnInit {
  readonly propertyId = input<number | null>(null);
  readonly type = input<InquiryType>('Contact');
  readonly showMessage = input(false);
  private api = inject(ApiService);
  private i18n = inject(I18n);

  protected name = '';
  protected phone = '';
  protected email = '';
  protected message = '';
  protected website = '';
  protected sending = signal(false);
  protected sent = signal<SentInquiry | null>(null);
  protected error = signal('');
  protected hours = ['10:00', '12:00', '14:00', '16:00', '18:00'];
  protected days = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i + 1);
    return { iso: d.toISOString().slice(0, 10), dd: d.getDate(), date: d };
  });
  protected day = signal(this.days[0].iso);
  protected time = signal('12:00');
  protected buttonText = computed(() => {
    this.i18n.lang();
    if (this.type() !== 'Viewing') return this.i18n.t('p.sendReq');
    const d = this.days.find((x) => x.iso === this.day());
    return `${this.i18n.t('p.book')} · ${d ? this.wd(d.date) : ''} ${d?.dd}, ${this.time()}`;
  });

  ngOnInit() { this.restore(); }

  private get key() { return `dp-inq-${this.propertyId() ?? 'general'}`; }

  private restore() {
    const st = readStore(this.key);
    if (st?.sent) this.sent.set(st.sent);
    const d = st?.draft ?? (st?.sent ? { name: st.sent.name, phone: st.sent.phone, email: st.sent.email } : readStore('dp-inq-me')?.draft);
    if (d) { this.name = d.name ?? ''; this.phone = d.phone ?? ''; this.email = d.email ?? ''; this.message = d.message ?? ''; }
  }

  saveDraft() {
    const st = readStore(this.key) ?? {};
    st.draft = { name: this.name, phone: this.phone, email: this.email, message: this.message };
    writeStore(this.key, st);
  }

  again() {
    this.message = '';
    this.sent.set(null);
    const st = readStore(this.key) ?? {};
    delete st.sent; st.draft = { name: this.name, phone: this.phone, email: this.email, message: '' };
    writeStore(this.key, st);
  }

  wd(d: Date) { return weekdayShort(d, this.i18n.lang()); }

  submit() {
    this.error.set('');
    if (this.name.trim().length < 2 || this.phone.trim().length < 6) { this.error.set(this.i18n.t('form.required')); return; }
    this.sending.set(true);
    this.api.sendInquiry({
      propertyId: this.propertyId(),
      type: this.type(),
      name: this.name.trim(),
      phone: this.phone.trim(),
      email: this.email.trim() || null,
      message: this.message.trim() || null,
      preferredDate: this.type() === 'Viewing' ? new Date(`${this.day()}T${this.time()}:00`).toISOString() : null,
      website: this.website,
      lang: this.i18n.lang(),
    }).subscribe({
      next: () => {
        this.sending.set(false);
        const sent: SentInquiry = { name: this.name.trim(), phone: this.phone.trim(), email: this.email.trim(), message: this.message.trim(), at: new Date().toISOString() };
        this.sent.set(sent);
        writeStore(this.key, { sent });
        writeStore('dp-inq-me', { draft: { name: sent.name, phone: sent.phone, email: sent.email } });
      },
      error: () => { this.sending.set(false); this.error.set(this.i18n.t('form.error')); },
    });
  }
}

interface SentInquiry { name: string; phone: string; email: string; message: string; at: string; }
interface Draft { name?: string; phone?: string; email?: string; message?: string; }
interface Store { sent?: SentInquiry; draft?: Draft; }

function readStore(key: string): Store | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}
function writeStore(key: string, v: Store) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked */ }
}
