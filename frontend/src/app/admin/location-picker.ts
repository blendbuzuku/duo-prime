import { AfterViewInit, Component, ElementRef, OnDestroy, effect, input, output, viewChild } from '@angular/core';
import * as L from 'leaflet';

/** Click on the map to set the property's location. */
@Component({
  selector: 'app-location-picker',
  template: `<div #el class="map"></div>`,
  styles: `:host { display: block; } .map { height: 320px; border-radius: 14px; overflow: hidden; border: 1px solid var(--line-strong); cursor: crosshair; }`,
})
export class LocationPicker implements AfterViewInit, OnDestroy {
  readonly lat = input<number | null>(null);
  readonly lng = input<number | null>(null);
  readonly picked = output<{ lat: number; lng: number }>();
  private el = viewChild.required<ElementRef<HTMLDivElement>>('el');
  private map?: L.Map;
  private marker?: L.Marker;
  private icon = L.divIcon({ className: 'pin-wrap', html: '<span class="price-pin hot">📍</span>', iconSize: [0, 0] });

  constructor() {
    effect(() => {
      const lat = this.lat(), lng = this.lng();
      if (!this.map || lat == null || lng == null) return;
      this.place(lat, lng);
    });
  }

  ngAfterViewInit() {
    const lat = this.lat(), lng = this.lng();
    this.map = L.map(this.el().nativeElement).setView(lat != null && lng != null ? [lat, lng] : [42.6629, 21.1655], lat != null ? 15 : 12);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19, subdomains: 'abcd', attribution: '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(this.map);
    if (lat != null && lng != null) this.place(lat, lng);
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      const p = { lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) };
      this.place(p.lat, p.lng);
      this.picked.emit(p);
    });
  }

  /** Moves the map to a city when the admin picks one and no pin is set yet. */
  flyTo(lat: number, lng: number) { this.map?.flyTo([lat, lng], 13); }

  private place(lat: number, lng: number) {
    if (!this.map) return;
    if (this.marker) this.marker.setLatLng([lat, lng]);
    else this.marker = L.marker([lat, lng], { icon: this.icon }).addTo(this.map);
  }

  ngOnDestroy() { this.map?.remove(); }
}
