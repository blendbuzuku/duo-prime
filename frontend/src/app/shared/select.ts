import { Component, ElementRef, HostListener, computed, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Icon } from './icon';

export interface SelectOption<T = unknown> { value: T; label: string; }

let nextId = 0;

/**
 * A dropdown that looks like the rest of the site (native <select> lists can't be styled).
 * Works with ngModel and reactive forms. Keyboard: arrows, Enter, Escape, Home/End, type a letter to jump.
 */
@Component({
  selector: 'app-select',
  imports: [Icon],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  template: `
    <button type="button" class="trigger" [class]="'trigger v-' + variant()" [class.open]="open()" [disabled]="disabled()"
            role="combobox" aria-haspopup="listbox" [attr.aria-expanded]="open()" [attr.aria-controls]="listId"
            [attr.aria-label]="ariaLabel() || null" [attr.aria-activedescendant]="open() ? listId + '-' + active() : null"
            (click)="$event.preventDefault(); toggle()" (keydown)="onKey($event)" (blur)="touched()">
      <span class="val">{{ current()?.label ?? placeholder() }}</span>
      <app-icon class="chev" name="chevD" [size]="15" />
    </button>
    @if (open()) {
      <ul class="panel" role="listbox" [id]="listId" [class.right]="alignRight()">
        @for (o of options(); track $index; let i = $index) {
          <li role="option" [id]="listId + '-' + i" [attr.aria-selected]="isSel(o)" [class.sel]="isSel(o)" [class.act]="i === active()"
              (mousedown)="$event.preventDefault()" (mouseenter)="active.set(i)" (click)="$event.preventDefault(); $event.stopPropagation(); pick(o)">
            <span>{{ o.label }}</span>
            @if (isSel(o)) { <app-icon name="check" [size]="15" /> }
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { position: relative; display: inline-block; min-width: 0; }
    :host(.block) { display: block; }
    .trigger { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; cursor: pointer;
      color: var(--text); font: inherit; text-align: left; transition: border-color .2s, background .2s; }
    .trigger:disabled { opacity: .6; cursor: default; }
    .val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .chev { color: var(--text-3); transition: transform .2s; flex: none; }
    .trigger.open .chev { transform: rotate(180deg); color: var(--gold); }

    /* Looks like .input (forms) */
    .v-input { min-height: 46px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line-strong); background: rgba(7,19,15,.55); }
    .v-input:hover, .v-input.open { border-color: var(--text-3); }
    .v-input.open, .v-input:focus-visible { border-color: var(--action); background: rgba(7,19,15,.8); }
    /* Rounded pill, used in the search bar */
    .v-pill { min-height: 40px; padding: 0 14px 0 16px; border-radius: 999px; border: 1px solid var(--line-strong); background: rgba(7,19,15,.55);
      font-weight: 600; font-size: 13.5px; }
    .v-pill:hover { border-color: var(--text-3); }
    .v-pill.open, .v-pill:focus-visible { border-color: var(--action); }
    /* No box, used inside the home search dock */
    .v-bare { padding: 0; border: 0; background: none; font-size: 15.5px; font-weight: 600; min-height: 26px; }

    .panel { position: absolute; z-index: 1200; top: calc(100% + 8px); left: 0; min-width: 100%; width: max-content; max-width: min(320px, 90vw);
      max-height: 320px; overflow-y: auto; margin: 0; padding: 6px; list-style: none;
      background: var(--ink-850); border: 1px solid var(--line-strong); border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0,0,0,.55); animation: pop .14s ease-out; }
    .panel.right { left: auto; right: 0; }
    @keyframes pop { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
    li { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 10px 12px; border-radius: 10px;
      font-size: 14px; font-weight: 600; color: var(--text-2); cursor: pointer; white-space: nowrap; }
    li.act { background: rgba(255,255,255,.06); color: var(--text); }
    li.sel { color: var(--gold); }
    li app-icon { color: var(--gold); }
    .panel::-webkit-scrollbar { width: 8px; }
    .panel::-webkit-scrollbar-thumb { background: var(--line-strong); border-radius: 8px; }
  `,
})
export class SelectComponent implements ControlValueAccessor {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly options = input<SelectOption[]>([]);
  readonly variant = input<'input' | 'pill' | 'bare'>('input');
  readonly placeholder = input('');
  readonly ariaLabel = input('');
  readonly alignRight = input(false);

  protected listId = `dp-select-${nextId++}`;
  protected open = signal(false);
  protected active = signal(0);
  protected value = signal<unknown>(null);
  protected disabled = signal(false);
  protected current = computed(() => this.options().find((o) => this.same(o.value, this.value())));

  private onChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(v: unknown) { this.value.set(v); }
  registerOnChange(fn: (v: unknown) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(d: boolean) { this.disabled.set(d); }

  /** '' and null both mean "nothing chosen", so treat them as the same. */
  private same(a: unknown, b: unknown) { return a === b || ((a === '' || a == null) && (b === '' || b == null)); }
  protected isSel(o: SelectOption) { return this.same(o.value, this.value()); }
  protected touched() { if (!this.open()) this.onTouched(); }

  toggle() { this.open() ? this.close() : this.show(); }

  private show() {
    const i = this.options().findIndex((o) => this.isSel(o));
    this.active.set(Math.max(0, i));
    this.open.set(true);
    setTimeout(() => this.host.nativeElement.querySelector('li.act')?.scrollIntoView({ block: 'nearest' }));
  }

  private close() { this.open.set(false); this.onTouched(); }

  pick(o: SelectOption) {
    if (!this.same(o.value, this.value())) { this.value.set(o.value); this.onChange(o.value); }
    this.close();
    this.host.nativeElement.querySelector<HTMLButtonElement>('.trigger')?.focus();
  }

  onKey(e: KeyboardEvent) {
    const n = this.options().length;
    if (!n) return;
    const move = (i: number) => {
      this.active.set((i + n) % n);
      setTimeout(() => this.host.nativeElement.querySelector('li.act')?.scrollIntoView({ block: 'nearest' }));
    };
    switch (e.key) {
      case 'ArrowDown': case 'ArrowUp':
        e.preventDefault();
        if (!this.open()) { this.show(); return; }
        move(this.active() + (e.key === 'ArrowDown' ? 1 : -1));
        return;
      case 'Home': if (this.open()) { e.preventDefault(); move(0); } return;
      case 'End': if (this.open()) { e.preventDefault(); move(n - 1); } return;
      case 'Enter': case ' ':
        e.preventDefault();
        if (this.open()) this.pick(this.options()[this.active()]); else this.show();
        return;
      case 'Escape': if (this.open()) { e.preventDefault(); this.close(); } return;
      case 'Tab': if (this.open()) this.close(); return;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const k = e.key.toLowerCase();
          const start = this.active() + 1;
          for (let j = 0; j < n; j++) {
            const i = (start + j) % n;
            if (this.options()[i].label.toLowerCase().startsWith(k)) { if (!this.open()) this.show(); move(i); break; }
          }
        }
    }
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close();
  }
}
