import { AfterViewInit, Component, ElementRef, OnDestroy, effect, inject, input, output, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { PropertyCard } from '../core/models';
import { formatShortEur } from '../core/format';
import { FavoritesService } from '../core/favorites.service';

const KOSOVO_CENTER: L.LatLngTuple = [42.6, 20.9];

@Component({
  selector: 'app-listing-map',
  template: `<div #el class="map"></div>`,
  styles: `:host { display: block; height: 100%; } .map { height: 100%; width: 100%; border-radius: inherit; }`,
})
export class ListingMap implements AfterViewInit, OnDestroy {
  readonly items = input<PropertyCard[]>([]);
  readonly hoveredId = input<number | null>(null);
  /** Single property mode (property page): no price pins, just one marker. */
  readonly single = input<{ lat: number; lng: number } | null>(null);
  readonly moved = output<string>();
  readonly hover = output<number | null>();

  private el = viewChild.required<ElementRef<HTMLDivElement>>('el');
  private router = inject(Router);
  private fav = inject(FavoritesService);
  private map?: L.Map;
  private layer = L.layerGroup();
  private markers = new Map<number, L.Marker>();
  private fitted = false;
  private programmaticMove = false;

  constructor() {
    effect(() => { const list = this.items(); if (this.map) this.render(list); });
    effect(() => {
      const id = this.hoveredId();
      this.markers.forEach((m, mid) => {
        const el = m.getElement()?.querySelector('.price-pin');
        el?.classList.toggle('hot', mid === id);
        if (mid === id) m.setZIndexOffset(1000); else m.setZIndexOffset(0);
      });
    });
  }

  ngAfterViewInit() {
    this.map = L.map(this.el().nativeElement, { zoomControl: true, scrollWheelZoom: !this.single(), attributionControl: true })
      .setView(KOSOVO_CENTER, 9);
    // CARTO dark basemap (OpenStreetMap data). Free for light use; see README for production notes.
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19, subdomains: 'abcd',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(this.map);
    this.layer.addTo(this.map);

    const s = this.single();
    if (s) {
      L.marker([s.lat, s.lng], {
        icon: L.divIcon({ className: 'pin-wrap', html: '<span class="price-pin hot">●</span>', iconSize: [0, 0] }),
      }).addTo(this.map);
      this.map.setView([s.lat, s.lng], 15);
      return;
    }

    this.map.on('moveend', () => {
      if (this.programmaticMove) return;
      const b = this.map!.getBounds();
      this.moved.emit([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map((n) => n.toFixed(5)).join(','));
    });
    this.render(this.items());
    this.programmaticMove = true;
    setTimeout(() => { this.map?.invalidateSize(); setTimeout(() => (this.programmaticMove = false), 400); }, 50);
  }

  /** Frames the map around the current results (used after filters change). */
  fitToItems() { this.fitted = false; this.render(this.items()); }

  private render(list: PropertyCard[]) {
    if (!this.map || this.single()) return;
    this.layer.clearLayers();
    this.markers.clear();
    const pts: L.LatLngTuple[] = [];
    for (const p of list) {
      if (p.latitude == null || p.longitude == null) continue;
      const cls = this.fav.seen(p.id) ? 'price-pin seen' : 'price-pin';
      const label = formatShortEur(p.price) + (p.listingType === 'Rent' ? '/m' : '');
      const m = L.marker([p.latitude, p.longitude], {
        icon: L.divIcon({ className: 'pin-wrap', html: `<span class="${cls}">${label}</span>`, iconSize: [0, 0] }),
        title: p.title, keyboard: true,
      });
      m.on('click', () => this.router.navigate(['/prona', p.slug]));
      m.on('mouseover', () => this.hover.emit(p.id));
      m.on('mouseout', () => this.hover.emit(null));
      m.addTo(this.layer);
      this.markers.set(p.id, m);
      pts.push([p.latitude, p.longitude]);
    }
    if (!this.fitted && pts.length) {
      this.programmaticMove = true;
      this.map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 15, animate: false });
      this.fitted = true;
      setTimeout(() => (this.programmaticMove = false), 400);
    }
  }

  ngOnDestroy() { this.map?.remove(); }
}
