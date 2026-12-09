import { Injectable, computed, signal } from '@angular/core';

const FAV = 'duoprime.favorites';
const SEEN = 'duoprime.seen';

/** Saved homes and "already viewed" marks live in the visitor's browser. No account needed. */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private ids = signal<number[]>(this.read(FAV));
  private seenIds = signal<number[]>(this.read(SEEN));
  readonly count = computed(() => this.ids().length);
  readonly all = this.ids.asReadonly();

  has(id: number) { return this.ids().includes(id); }
  seen(id: number) { return this.seenIds().includes(id); }

  toggle(id: number) {
    const next = this.has(id) ? this.ids().filter((x) => x !== id) : [id, ...this.ids()].slice(0, 100);
    this.ids.set(next);
    localStorage.setItem(FAV, JSON.stringify(next));
  }

  markSeen(id: number) {
    if (this.seen(id)) return;
    const next = [id, ...this.seenIds()].slice(0, 300);
    this.seenIds.set(next);
    localStorage.setItem(SEEN, JSON.stringify(next));
  }

  private read(key: string): number[] {
    try { const v = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
  }
}
