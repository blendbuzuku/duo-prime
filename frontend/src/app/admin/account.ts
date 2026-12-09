import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-admin-account',
  imports: [FormsModule],
  template: `
    <h1>Llogaria</h1>
    <form class="card panel box" (ngSubmit)="submit()">
      <h2>Ndrysho fjalëkalimin</h2>
      <label class="field"><span class="label">Fjalëkalimi aktual</span>
        <input class="input" type="password" name="cur" [(ngModel)]="current" required autocomplete="current-password" /></label>
      <label class="field"><span class="label">Fjalëkalimi i ri (të paktën 8 shenja)</span>
        <input class="input" type="password" name="new" [(ngModel)]="next" required minlength="8" autocomplete="new-password" /></label>
      <label class="field"><span class="label">Përsërite fjalëkalimin e ri</span>
        <input class="input" type="password" name="new2" [(ngModel)]="next2" required autocomplete="new-password" /></label>
      @if (error()) { <div class="err-box">{{ error() }}</div> }
      @if (ok()) { <div class="ok-box">Fjalëkalimi u ndryshua.</div> }
      <button class="btn btn-action no-knob" type="submit" [disabled]="busy()">Ruaj</button>
    </form>
  `,
  styles: `h1 { font-size: 28px; margin-bottom: 18px; } .box { max-width: 460px; display: flex; flex-direction: column; gap: 14px; } h2 { font-size: 17px; }`,
})
export class AdminAccount {
  private api = inject(ApiService);
  protected current = ''; protected next = ''; protected next2 = '';
  protected busy = signal(false); protected ok = signal(false); protected error = signal('');

  submit() {
    this.ok.set(false); this.error.set('');
    if (this.next.length < 8) { this.error.set('Fjalëkalimi i ri duhet të ketë të paktën 8 shenja.'); return; }
    if (this.next !== this.next2) { this.error.set('Fjalëkalimet e reja nuk përputhen.'); return; }
    this.busy.set(true);
    this.api.changePassword(this.current, this.next).subscribe({
      next: () => { this.busy.set(false); this.ok.set(true); this.current = this.next = this.next2 = ''; },
      error: (e: HttpErrorResponse) => { this.busy.set(false); this.error.set(e.status === 400 ? 'Fjalëkalimi aktual është i gabuar.' : 'Nuk u ndryshua. Provo përsëri.'); },
    });
  }
}
