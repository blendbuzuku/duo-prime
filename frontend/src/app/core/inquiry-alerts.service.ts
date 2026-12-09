import { Injectable, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ApiService } from './api.service';

/** Polls for unhandled enquiries while the admin panel is open and alerts the owner. */
@Injectable({ providedIn: 'root' })
export class InquiryAlerts {
  private api = inject(ApiService);
  private title = inject(Title);
  private timer?: ReturnType<typeof setInterval>;
  private last = -1;
  private baseTitle = '';

  readonly unread = signal(0);
  readonly canNotify = signal(typeof Notification !== 'undefined' && Notification.permission === 'default');

  start() {
    if (this.timer) return;
    this.baseTitle = this.title.getTitle().replace(/^\(\d+\)\s*/, '');
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 30_000);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
    this.last = -1;
    this.title.setTitle(this.baseTitle);
  }

  refresh() {
    this.api.inquiries(false, 1).subscribe({
      next: r => {
        const n = r.total;
        if (this.last >= 0 && n > this.last) this.alert(n - this.last);
        this.last = n;
        this.unread.set(n);
        this.title.setTitle(n ? `(${n}) ${this.baseTitle}` : this.baseTitle);
      },
      error: () => {},
    });
  }

  async askPermission() {
    if (typeof Notification === 'undefined') return;
    await Notification.requestPermission();
    this.canNotify.set(Notification.permission === 'default');
  }

  private alert(added: number) {
    this.beep();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const n = new Notification('DUO PRIME: kërkesë e re', {
        body: added === 1 ? 'Dikush ju ka shkruar në faqe.' : `${added} kërkesa të reja në faqe.`,
        icon: '/favicon.ico',
        tag: 'duoprime-inquiry',
      });
      n.onclick = () => { window.focus(); location.assign('/admin/kerkesat'); };
    }
  }

  private beep() {
    try {
      const ctx = new AudioContext();
      [0, 0.18].forEach((t, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = i ? 1046 : 784;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.25);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + t);
        o.stop(ctx.currentTime + t + 0.3);
      });
    } catch { /* audio blocked until user interacts */ }
  }
}
