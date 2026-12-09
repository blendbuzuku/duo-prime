import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-admin-login',
  imports: [FormsModule, RouterLink, Icon, Logo],
  template: `
    <div class="page">
      <form class="card box" (ngSubmit)="submit()">
        <a routerLink="/" class="brand"><app-logo [size]="20" /></a>
        <h1>Hyrja për administratorin</h1>
        <p class="muted">Vetëm për pronarin e faqes.</p>
        <label class="field"><span class="label">Email</span>
          <input class="input" name="email" type="email" [(ngModel)]="email" required autocomplete="username" autofocus /></label>
        <label class="field"><span class="label">Fjalëkalimi</span>
          <input class="input" name="password" type="password" [(ngModel)]="password" required autocomplete="current-password" /></label>
        @if (error()) { <div class="err-box">{{ error() }}</div> }
        <button class="btn btn-action btn-block btn-lg" type="submit" [disabled]="busy()">
          <app-icon name="key" [size]="18" />{{ busy() ? 'Duke hyrë…' : 'Hyr' }}<span class="knob"><app-icon name="arrow" [size]="16" /></span>
        </button>
      </form>
    </div>
  `,
  styles: `
    .page { min-height: 100vh; display: grid; place-items: center; padding: 20px; }
    .box { width: min(420px, 100%); padding: 32px; display: flex; flex-direction: column; gap: 16px; }
    .brand { margin-bottom: 8px; }
    h1 { font-size: 24px; }
  `,
})
export class AdminLogin {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected email = '';
  protected password = '';
  protected busy = signal(false);
  protected error = signal('');

  submit() {
    this.error.set('');
    this.busy.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/admin']),
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(e.status === 429 ? 'Shumë tentativa. Provo përsëri pas pak minutash.' : 'Email ose fjalëkalim i gabuar.');
      },
    });
  }
}
