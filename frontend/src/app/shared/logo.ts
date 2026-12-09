import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <span class="logo" [style.font-size.px]="size()">
      <svg viewBox="0 0 64 64" [attr.width]="size() * 1.6" [attr.height]="size() * 1.6" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#143268" stroke="rgba(255,255,255,.18)"/>
        <path d="M14 34 32 18l18 16" fill="none" stroke="#FFB21E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="22" y="34" width="20" height="14" rx="3" fill="#fff"/>
      </svg>
      <span class="word">DUO<b>PRIME</b></span>
    </span>`,
  styles: `
    .logo { display: inline-flex; align-items: center; gap: .55em; font-weight: 800; letter-spacing: -.02em; }
    .word b { color: var(--action); margin-left: .18em; }
  `,
})
export class Logo { readonly size = input(20); }
