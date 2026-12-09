import { AfterViewInit, Component, ElementRef, OnDestroy, effect, inject, input, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { CITY_CENTERS, CityStat } from '../core/models';

/** Kosovo map with one bubble per city showing how many homes it has. */
@Component({
  selector: 'app-city-map',
  template: `<div #el class="map"></div>`,
  styles: `:host { display: block; height: 100%; } .map { height: 100%; min-height: 420px; }`,
})
export class CityMap implements AfterViewInit, OnDestroy {
  readonly cities = input<CityStat[]>([]);
  readonly listingType = input<'Sale' | 'Rent'>('Sale');
  private el = viewChild.required<ElementRef<HTMLDivElement>>('el');
  private router = inject(Router);
  private map?: L.Map;
  private layer = L.layerGroup();

  constructor() { effect(() => { const c = this.cities(); this.listingType(); if (this.map) this.render(c); }); }

  ngAfterViewInit() {
    this.map = L.map(this.el().nativeElement, { scrollWheelZoom: false, zoomControl: false, attributionControl: true })
      .setView([42.58, 20.9], 8);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
      maxZoom: 12, subdomains: 'abcd',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(this.map);
    this.layer.addTo(this.map);
    this.render(this.cities());
  }

  private render(list: CityStat[]) {
    this.layer.clearLayers();
    for (const c of list) {
      const pos = CITY_CENTERS[c.city];
      if (!pos) continue;
      const size = Math.round(34 + Math.min(26, c.count * 1.5));
      const html = `<span class="city-bubble" style="width:${size}px;height:${size}px"><b>${c.count}</b></span><span class="city-name">${c.city}</span>`;
      L.marker(pos, { icon: L.divIcon({ className: 'pin-wrap', html, iconSize: [0, 0] }), title: c.city, keyboard: true })
        .on('click', () => this.router.navigate(['/kerko'], { queryParams: { city: c.city, listingType: this.listingType() } }))
        .addTo(this.layer);
    }
  }

  ngOnDestroy() { this.map?.remove(); }
}
