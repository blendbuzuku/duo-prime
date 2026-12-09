import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { ApiService } from '../core/api.service';
import { I18n } from '../core/i18n';
import { EurPipe } from '../core/format';
import { CITIES, CITY_CENTERS, ListingStatus, ListingType, PROPERTY_TYPES, PropertyDetail, PropertyImage, PropertyType, PropertyUpsert, STATUSES, hasRooms, isBuilding, toAres } from '../core/models';
import { Icon } from '../shared/icon';
import { SelectComponent, SelectOption } from '../shared/select';
import { LocationPicker } from './location-picker';

const FEATURE_SUGGESTIONS = ['Leje ndërtimi', 'Qasje në rrugë', 'Rrymë', 'Ujë', 'Kanalizim', 'Vitrinë në rrugë', 'Ballkon', 'Ngrohje qendrore', 'Kondicioner', 'Depo', 'Kuzhinë e pajisur', 'Pamje nga qyteti', 'Dyer të blinduara', 'Interfon me video', 'Oborr', 'Garazh', 'Afër shkollës', 'Panele solare'];

@Component({
  selector: 'app-admin-property-edit',
  imports: [SelectComponent, ReactiveFormsModule, RouterLink, EurPipe, Icon, LocationPicker],
  template: `
    <div class="row top">
      <a class="btn btn-sm" routerLink="/admin/prona"><app-icon name="back" [size]="15" />Pronat</a>
      <h1>{{ isNew() ? 'Pronë e re' : 'Ndrysho pronën' }}</h1>
      <div class="grow"></div>
      @if (saved(); as s) { @if (s.status !== 'Draft') { <a class="btn btn-sm" [routerLink]="['/prona', s.slug]" target="_blank"><app-icon name="eye" [size]="15" />Shiko në faqe</a> } }
    </div>

    @if (loadError()) { <div class="err-box">Prona nuk u gjet.</div> }

    <form [formGroup]="form" (ngSubmit)="save()" class="layout">
      <div class="col">
        <section class="card panel">
          <h2>1. Bazat</h2>
          <div class="grid3">
            <div class="field"><span class="label">Lloji i shpalljes</span>
              <app-select class="block" formControlName="listingType" [options]="opts(listingTypes, 'lt.')" ariaLabel="Lloji i shpalljes" /></div>
            <div class="field"><span class="label">Lloji i pronës</span>
              <app-select class="block" formControlName="propertyType" [options]="opts(types, 'type.')" ariaLabel="Lloji i pronës" /></div>
            <div class="field"><span class="label">Statusi</span>
              <app-select class="block" formControlName="status" [options]="opts(statuses, 'status.')" ariaLabel="Statusi" /></div>
          </div>
          <label class="field"><span class="label">Titulli (shqip) *</span>
            <input class="input" formControlName="title" placeholder="p.sh. Banesë 2+1 në Arbëri, Prishtinë" />
            @if (invalid('title')) { <span class="error-text">Shkruaj një titull (të paktën 3 shkronja).</span> }</label>
          <label class="field"><span class="label">Titulli (anglisht, opsional)</span>
            <input class="input" formControlName="titleEn" placeholder="e.g. 2-bedroom apartment in Arbëria, Prishtina" /></label>
          <label class="field"><span class="label">Përshkrimi (shqip)</span>
            <textarea class="input" formControlName="description" rows="6"></textarea></label>
          <label class="field"><span class="label">Përshkrimi (anglisht, opsional)</span>
            <textarea class="input" formControlName="descriptionEn" rows="4"></textarea></label>
        </section>

        <section class="card panel">
          <h2>2. Çmimi dhe madhësia</h2>
          <div class="grid3">
            <label class="field"><span class="label">Çmimi (€){{ form.value.listingType === 'Rent' ? ' në muaj' : '' }} *</span>
              <input class="input" type="number" min="0" formControlName="price" />
              @if (invalid('price')) { <span class="error-text">Vendos çmimin.</span> }</label>
            <label class="field"><span class="label">Sipërfaqja (m²) *</span>
              <input class="input" type="number" min="1" formControlName="areaM2" />
              @if (invalid('areaM2')) { <span class="error-text">Vendos sipërfaqen.</span> }</label>
            @if (isLand()) {
              <div class="field"><span class="label">Ari / çmimi për ar</span><div class="calc">{{ ares() }} ari · {{ ppm() * 100 | eur }}</div></div>
            } @else {
              <div class="field"><span class="label">Çmimi për m²</span><div class="calc">{{ ppm() | eur }}</div></div>
            }
            @if (rooms()) {
              <label class="field"><span class="label">Dhoma gjumi</span><input class="input" type="number" min="0" formControlName="bedrooms" /></label>
            }
            @if (building()) {
              <label class="field"><span class="label">Banjo / WC</span><input class="input" type="number" min="0" formControlName="bathrooms" /></label>
              <label class="field"><span class="label">Viti i ndërtimit</span><input class="input" type="number" min="1800" max="2100" formControlName="yearBuilt" /></label>
            }
            @if (!isLand()) {
              <label class="field"><span class="label">Kati</span><input class="input" type="number" formControlName="floor" /></label>
            }
            @if (building()) {
              <label class="field"><span class="label">Gjithsej kate</span><input class="input" type="number" min="0" formControlName="totalFloors" /></label>
            }
          </div>
          @if (isLand()) {
            <p class="hint">Për tokë plotësoni vetëm sipërfaqen në m² (1 ar = 100 m²). Shtoni te veçoritë p.sh. “Leje ndërtimi”, “Qasje në rrugë”.</p>
          } @else {
          <div class="checks">
            @if (building()) { <label class="check"><input type="checkbox" formControlName="hasElevator" />Ashensor</label> }
            <label class="check"><input type="checkbox" formControlName="hasParking" />Parking</label>
            @if (building()) { <label class="check"><input type="checkbox" formControlName="isFurnished" />E mobiluar</label> }
          </div>
          }
          @if (!isNew()) { <p class="hint"><app-icon name="down" [size]="14" /> Nëse e ul çmimin, faqja shfaq automatikisht “Çmimi u ul”.</p> }
        </section>

        <section class="card panel">
          <h2>3. Vendndodhja</h2>
          <div class="grid3">
            <label class="field"><span class="label">Qyteti *</span>
              <input class="input" formControlName="city" list="cities" (change)="cityChanged()" />
              <datalist id="cities">@for (c of cities; track c) { <option [value]="c"></option> }</datalist></label>
            <label class="field"><span class="label">Lagjja</span><input class="input" formControlName="neighborhood" placeholder="p.sh. Arbëria" /></label>
            <label class="field"><span class="label">Adresa / rruga</span><input class="input" formControlName="address" /></label>
          </div>
          <p class="hint"><app-icon name="pin" [size]="14" /> Kliko në hartë për të vendosur pikën e saktë. @if (form.value.latitude != null) { <span class="faint">({{ form.value.latitude }}, {{ form.value.longitude }})</span> }</p>
          <app-location-picker [lat]="form.value.latitude ?? null" [lng]="form.value.longitude ?? null" (picked)="form.patchValue({ latitude: $event.lat, longitude: $event.lng }); form.markAsDirty()" />
        </section>

        <section class="card panel">
          <h2>4. Karakteristikat dhe media</h2>
          <div class="feats">
            @for (f of features(); track f) { <button type="button" class="chip on" (click)="toggleFeature(f)">{{ f }} <app-icon name="close" [size]="12" /></button> }
          </div>
          <div class="feats">
            @for (f of suggestions(); track f) { <button type="button" class="chip" (click)="toggleFeature(f)"><app-icon name="plus" [size]="12" />{{ f }}</button> }
          </div>
          <div class="row add">
            <input #nf class="input" placeholder="Shto karakteristikë tjetër…" (keydown.enter)="$event.preventDefault(); addFeature(nf.value); nf.value = ''" />
            <button class="btn" type="button" (click)="addFeature(nf.value); nf.value = ''">Shto</button>
          </div>
          <div class="grid2">
            <label class="field"><span class="label">Ose linku i videos (YouTube etj.)</span><input class="input" formControlName="videoUrl" placeholder="https://" />
              @if (invalid('videoUrl')) { <span class="error-text">Linku duhet të fillojë me https://</span> }</label>
            <label class="field"><span class="label">Linku i turit 3D</span><input class="input" formControlName="virtualTourUrl" placeholder="https://" />
              @if (invalid('virtualTourUrl')) { <span class="error-text">Linku duhet të fillojë me https://</span> }</label>
          </div>
        </section>

        <section class="card panel">
          <h2>5. Fotot</h2>
          @if (isNew() && !saved()) {
            <p class="muted">Ruaje pronën një herë, pastaj mund të ngarkosh fotot këtu.</p>
          } @else {
            <label class="drop" [class.over]="dragOver()" (dragover)="$event.preventDefault(); dragOver.set(true)" (dragleave)="dragOver.set(false)" (drop)="onDrop($event)">
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple (change)="onFiles($any($event.target).files); $any($event.target).value = ''" hidden />
              <app-icon name="upload" [size]="28" />
              <b>Tërhiq fotot këtu ose kliko për t’i zgjedhur</b>
              <span class="faint">JPG, PNG ose WebP · deri në 10 MB secila · foto e parë është kopertina</span>
            </label>
            @if (uploading()) { <div class="progress"><i [style.width.%]="progress()"></i></div> }
            @if (photoError()) { <div class="err-box">{{ photoError() }}</div> }
            <div class="photos">
              @for (img of images(); track img.id; let i = $index, first = $first, last = $last) {
                <div class="ph" [class.cover]="first" draggable="true" (dragstart)="dragIndex = i" (dragover)="$event.preventDefault()" (drop)="$event.stopPropagation(); dropOn(i)">
                  <img [src]="img.url" alt="" />
                  @if (first) { <span class="badge badge-new covertag">Kopertina</span> }
                  <div class="phbar">
                    <button type="button" class="mini" [disabled]="first" (click)="move(i, -1)" aria-label="Majtas"><app-icon name="chevL" [size]="14" /></button>
                    <button type="button" class="mini" [disabled]="first" (click)="move(i, -i)" title="Bëje kopertinë"><app-icon name="star" [size]="13" /></button>
                    <button type="button" class="mini" [disabled]="last" (click)="move(i, 1)" aria-label="Djathtas"><app-icon name="chevR" [size]="14" /></button>
                    <button type="button" class="mini del" (click)="removeImage(img)" aria-label="Fshi"><app-icon name="trash" [size]="14" /></button>
                  </div>
                </div>
              }
            </div>
          }
        </section>

        <section class="card panel">
          <h2>6. Videoja</h2>
          @if (isNew() && !saved()) {
            <p class="muted">Ruaje pronën një herë, pastaj mund të ngarkosh videon këtu.</p>
          } @else {
            @if (videoFile(); as v) {
              <video class="vprev" [src]="v" controls preload="metadata"></video>
              <div class="row vrow">
                <label class="btn btn-sm">
                  <input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" (change)="onVideo($any($event.target).files); $any($event.target).value = ''" hidden />
                  <app-icon name="upload" [size]="15" /> Zëvendëso videon
                </label>
                <button type="button" class="btn btn-sm btn-danger" (click)="removeVideo()"><app-icon name="trash" [size]="15" /> Fshi videon</button>
              </div>
            } @else {
              <label class="drop" [class.over]="videoOver()" (dragover)="$event.preventDefault(); videoOver.set(true)" (dragleave)="videoOver.set(false)"
                     (drop)="$event.preventDefault(); videoOver.set(false); onVideo($event.dataTransfer?.files ?? null)">
                <input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" (change)="onVideo($any($event.target).files); $any($event.target).value = ''" hidden />
                <app-icon name="video" [size]="28" />
                <b>Tërhiq videon këtu ose kliko për ta zgjedhur</b>
                <span class="faint">MP4, MOV (iPhone) ose WebM · deri në 500 MB · një video për pronë</span>
              </label>
            }
            @if (videoUploading()) { <div class="progress"><i [style.width.%]="videoProgress()"></i></div><p class="faint">Duke ngarkuar videon… {{ videoProgress() }}%</p> }
            @if (videoError()) { <div class="err-box">{{ videoError() }}</div> }
          }
        </section>
      </div>

      <aside class="side">
        <div class="card panel sticky">
          <h2>Besueshmëria</h2>
          <label class="check"><input type="checkbox" formControlName="isVerified" />E verifikuar nga ne (e kemi parë pronën)</label>
          <label class="check"><input type="checkbox" formControlName="ownershipChecked" />Pronësia e kontrolluar në Kadastër</label>
          <label class="check"><input type="checkbox" formControlName="isFeatured" />E zgjedhur (shfaqet në faqen kryesore)</label>
          <hr />
          @if (error()) { <div class="err-box">{{ error() }}</div> }
          @if (okMsg()) { <div class="ok-box">{{ okMsg() }}</div> }
          <button class="btn btn-action btn-block btn-lg" type="submit" [disabled]="busy()">
            {{ busy() ? 'Duke ruajtur…' : isNew() && !saved() ? 'Ruaj pronën' : 'Ruaj ndryshimet' }}<span class="knob"><app-icon name="check" [size]="16" /></span>
          </button>
          @if (form.value.status === 'Draft') { <p class="faint small">Statusi “Draft”: prona nuk shfaqet në faqe derisa ta bësh “Aktive”.</p> }
          @if (saved()) {
            <button class="btn btn-danger btn-block" type="button" (click)="remove()"><app-icon name="trash" [size]="16" />Fshi pronën</button>
          }
        </div>
      </aside>
    </form>
  `,
  styles: `
    .top { margin-bottom: 18px; gap: 14px; flex-wrap: wrap; } h1 { font-size: 26px; }
    @media (max-width: 600px) { .top h1 { order: -1; width: 100%; } .top .grow { display: none; } }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 22px; align-items: start; }
    .col { display: flex; flex-direction: column; gap: 18px; }
    section { display: flex; flex-direction: column; gap: 14px; }
    h2 { font-size: 17px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .calc { min-height: 46px; display: flex; align-items: center; font-weight: 800; color: var(--gold); font-size: 18px; }
    .checks { display: flex; gap: 22px; flex-wrap: wrap; }
    .hint { display: flex; align-items: center; gap: 6px; color: var(--text-2); font-size: 13px; flex-wrap: wrap; }
    .feats { display: flex; gap: 6px; flex-wrap: wrap; }
    .feats .chip { height: 32px; font-size: 13px; }
    .add .input { max-width: 360px; }
    .drop { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 30px; border: 2px dashed var(--line-strong); border-radius: 16px; cursor: pointer; text-align: center; color: var(--text-2); transition: border-color .2s, background .2s; }
    .drop:hover, .drop.over { border-color: var(--action); background: rgba(194,84,48,.06); color: var(--text); }
    .vprev { width: 100%; max-height: 360px; border-radius: 14px; background: #000; display: block; }
    .vrow { margin-top: 12px; gap: 10px; flex-wrap: wrap; }
    .progress { height: 6px; border-radius: 3px; background: rgba(255,255,255,.08); overflow: hidden; }
    .progress i { display: block; height: 100%; background: var(--action); transition: width .2s; }
    .photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
    .ph { position: relative; aspect-ratio: 4/3; border-radius: 12px; overflow: hidden; border: 2px solid transparent; background: var(--ink-800); cursor: grab; }
    .ph.cover { border-color: var(--action); }
    .ph img { width: 100%; height: 100%; object-fit: cover; }
    .covertag { position: absolute; top: 6px; left: 6px; background: var(--action); color: var(--action-ink); }
    .phbar { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: center; gap: 4px; padding: 6px; background: linear-gradient(transparent, rgba(0,0,0,.75)); }
    .mini { width: 28px; height: 28px; border-radius: 8px; border: 0; background: rgba(255,255,255,.15); color: #fff; cursor: pointer; display: grid; place-items: center; }
    .mini:hover:not([disabled]) { background: rgba(255,255,255,.3); }
    .mini[disabled] { opacity: .3; cursor: default; }
    .mini.del:hover { background: var(--bad); }
    .sticky { position: sticky; top: 20px; display: flex; flex-direction: column; gap: 14px; }
    hr { border: 0; border-top: 1px solid var(--line); width: 100%; margin: 4px 0; }
    .small { font-size: 12.5px; }
    @media (max-width: 1000px) { .layout { grid-template-columns: 1fr; } .grid3 { grid-template-columns: 1fr 1fr; } }
  `,
})
export class AdminPropertyEdit {
  readonly id = input<string>();
  private api = inject(ApiService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private picker = viewChild(LocationPicker);

  protected listingTypes: ListingType[] = ['Sale', 'Rent'];
  protected types = PROPERTY_TYPES;
  protected statuses = STATUSES;
  protected cities = CITIES;

  protected form = this.fb.group({
    title: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]),
    titleEn: this.fb.control<string | null>(null),
    description: this.fb.nonNullable.control(''),
    descriptionEn: this.fb.control<string | null>(null),
    listingType: this.fb.nonNullable.control<ListingType>('Sale'),
    propertyType: this.fb.nonNullable.control<PropertyType>('Apartment'),
    status: this.fb.nonNullable.control<ListingStatus>('Draft'),
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    areaM2: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    bedrooms: this.fb.nonNullable.control(1),
    bathrooms: this.fb.nonNullable.control(1),
    floor: this.fb.control<number | null>(null),
    totalFloors: this.fb.control<number | null>(null),
    yearBuilt: this.fb.control<number | null>(null),
    hasElevator: this.fb.nonNullable.control(false),
    hasParking: this.fb.nonNullable.control(false),
    isFurnished: this.fb.nonNullable.control(false),
    city: this.fb.nonNullable.control('Prishtina', Validators.required),
    neighborhood: this.fb.control<string | null>(null),
    address: this.fb.control<string | null>(null),
    latitude: this.fb.control<number | null>(null),
    longitude: this.fb.control<number | null>(null),
    isVerified: this.fb.nonNullable.control(false),
    ownershipChecked: this.fb.nonNullable.control(false),
    isFeatured: this.fb.nonNullable.control(false),
    videoUrl: this.fb.control<string | null>(null, Validators.pattern(/^https?:\/\/.+/)),
    virtualTourUrl: this.fb.control<string | null>(null, Validators.pattern(/^https?:\/\/.+/)),
  });

  protected features = signal<string[]>([]);
  protected suggestions = computed(() => FEATURE_SUGGESTIONS.filter((f) => !this.features().includes(f)));
  protected images = signal<PropertyImage[]>([]);
  protected saved = signal<PropertyDetail | null>(null);
  protected isNew = computed(() => !this.id());
  protected busy = signal(false);
  protected error = signal('');
  protected okMsg = signal('');
  protected loadError = signal(false);
  protected uploading = signal(false);
  protected progress = signal(0);
  protected photoError = signal('');
  private i18n = inject(I18n);
  private optCache = new Map<string, SelectOption[]>();
  /** Dropdown options with Albanian labels (cached so the same array is reused). */
  protected opts(values: readonly string[], prefix: string) {
    let o = this.optCache.get(prefix);
    if (!o) { o = values.map((v) => ({ value: v, label: this.i18n.t(prefix + v) })); this.optCache.set(prefix, o); }
    return o;
  }
  protected videoFile = signal<string | null>(null);
  protected videoOver = signal(false);
  protected videoUploading = signal(false);
  protected videoProgress = signal(0);
  protected videoError = signal('');
  protected dragOver = signal(false);
  protected dragIndex = -1;
  private formValue = signal(this.form.getRawValue());
  protected ptype = computed(() => this.formValue().propertyType ?? 'Apartment');
  protected isLand = computed(() => this.ptype() === 'Land');
  protected rooms = computed(() => hasRooms(this.ptype()));
  protected building = computed(() => isBuilding(this.ptype()));
  protected ares = computed(() => toAres(this.formValue().areaM2 ?? 0));
  protected ppm = computed(() => { const v = this.formValue(); return v.price && v.areaM2 ? Math.round(v.price / v.areaM2) : 0; });

  constructor() {
    this.form.valueChanges.subscribe(() => this.formValue.set(this.form.getRawValue()));
    queueMicrotask(() => {
      const id = Number(this.id());
      if (!id) return;
      this.api.adminProperty(id).subscribe({ next: (p) => this.fill(p), error: () => this.loadError.set(true) });
    });
  }

  private fill(p: PropertyDetail) {
    this.saved.set(p);
    this.images.set(p.images);
    this.videoFile.set(p.videoFileUrl);
    this.features.set(p.features);
    this.form.reset({
      title: p.title, titleEn: p.titleEn, description: p.description, descriptionEn: p.descriptionEn,
      listingType: p.listingType, propertyType: p.propertyType, status: p.status, price: p.price, areaM2: p.areaM2,
      bedrooms: p.bedrooms, bathrooms: p.bathrooms, floor: p.floor, totalFloors: p.totalFloors, yearBuilt: p.yearBuilt,
      hasElevator: p.hasElevator, hasParking: p.hasParking, isFurnished: p.isFurnished,
      city: p.city, neighborhood: p.neighborhood, address: p.address, latitude: p.latitude, longitude: p.longitude,
      isVerified: p.isVerified, ownershipChecked: p.ownershipChecked, isFeatured: p.isFeatured,
      videoUrl: p.videoUrl, virtualTourUrl: p.virtualTourUrl,
    });
  }

  invalid(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  cityChanged() {
    const c = CITY_CENTERS[this.form.controls.city.value];
    if (c && this.form.value.latitude == null) this.picker()?.flyTo(c[0], c[1]);
  }

  toggleFeature(f: string) { this.features.update((x) => x.includes(f) ? x.filter((y) => y !== f) : [...x, f]); }
  addFeature(f: string) { f = f.trim(); if (f && !this.features().includes(f)) this.features.update((x) => [...x, f]); }

  save() {
    this.error.set(''); this.okMsg.set('');
    if (this.form.invalid) { this.form.markAllAsTouched(); this.error.set('Kontrollo fushat me të kuqe.'); return; }
    const v = this.form.getRawValue();
    const t = v.propertyType;
    // Clear fields that don't apply to this type (e.g. bedrooms on land).
    if (!hasRooms(t)) v.bedrooms = 0;
    if (!isBuilding(t)) { v.bathrooms = 0; v.yearBuilt = null; v.totalFloors = null; v.hasElevator = false; v.isFurnished = false; }
    if (t === 'Land') { v.floor = null; v.hasParking = false; }
    const body: PropertyUpsert = { ...v, price: v.price ?? 0, areaM2: v.areaM2 ?? 0, features: this.features(),
      titleEn: v.titleEn || null, descriptionEn: v.descriptionEn || null, videoUrl: v.videoUrl || null, virtualTourUrl: v.virtualTourUrl || null,
      neighborhood: v.neighborhood || null, address: v.address || null };
    this.busy.set(true);
    const existing = this.saved();
    const req = existing ? this.api.updateProperty(existing.id, body) : this.api.createProperty(body);
    req.subscribe({
      next: (p) => {
        this.busy.set(false);
        this.fill(p);
        this.okMsg.set(existing ? 'U ruajt.' : 'Prona u krijua. Tani shto fotot më poshtë.');
        if (!existing) this.router.navigate(['/admin/prona', p.id], { replaceUrl: true });
      },
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        const errs = e.error?.errors as Record<string, string[]> | undefined;
        this.error.set(errs ? Object.values(errs).flat().join(' ') : 'Ruajtja dështoi. Provo përsëri.');
      },
    });
  }

  remove() {
    const p = this.saved();
    if (!p || !confirm(`Ta fshij përgjithmonë “${p.title}” dhe të gjitha fotot e saj?`)) return;
    this.api.deleteProperty(p.id).subscribe(() => this.router.navigate(['/admin/prona']));
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.dragOver.set(false);
    if (e.dataTransfer?.files?.length) this.onFiles(e.dataTransfer.files);
  }

  onFiles(list: FileList | null) {
    const p = this.saved();
    if (!p || !list?.length) return;
    const files = Array.from(list);
    const tooBig = files.find((f) => f.size > 10 * 1024 * 1024);
    if (tooBig) { this.photoError.set(`“${tooBig.name}” është më e madhe se 10 MB.`); return; }
    this.photoError.set(''); this.uploading.set(true); this.progress.set(0);
    this.api.uploadImages(p.id, files).subscribe({
      next: (ev) => {
        if (ev.type === HttpEventType.UploadProgress && ev.total) this.progress.set(Math.round((ev.loaded / ev.total) * 100));
        if (ev.type === HttpEventType.Response && ev.body) { this.images.set(ev.body); this.uploading.set(false); }
      },
      error: (e: HttpErrorResponse) => {
        this.uploading.set(false);
        const errs = e.error?.errors as Record<string, string[]> | undefined;
        this.photoError.set(errs ? Object.values(errs).flat().join(' ') : 'Ngarkimi dështoi.');
      },
    });
  }

  onVideo(list: FileList | null) {
    const p = this.saved();
    const file = list?.[0];
    if (!p || !file) return;
    if (file.size > 500 * 1024 * 1024) { this.videoError.set(`“${file.name}” është më e madhe se 500 MB.`); return; }
    this.videoError.set(''); this.videoUploading.set(true); this.videoProgress.set(0);
    this.api.uploadVideo(p.id, file).subscribe({
      next: (ev) => {
        if (ev.type === HttpEventType.UploadProgress && ev.total) this.videoProgress.set(Math.round((ev.loaded / ev.total) * 100));
        if (ev.type === HttpEventType.Response && ev.body) { this.videoFile.set(ev.body.url); this.videoUploading.set(false); }
      },
      error: (e: HttpErrorResponse) => {
        this.videoUploading.set(false);
        const errs = e.error?.errors as Record<string, string[]> | undefined;
        this.videoError.set(errs ? Object.values(errs).flat().join(' ') : e.status === 413 ? 'Videoja është shumë e madhe.' : 'Ngarkimi i videos dështoi.');
      },
    });
  }

  removeVideo() {
    const p = this.saved();
    if (!p || !confirm('Ta fshij videon?')) return;
    this.api.deleteVideo(p.id).subscribe({ next: () => this.videoFile.set(null), error: () => this.videoError.set('Fshirja dështoi.') });
  }

  move(i: number, delta: number) {
    const list = [...this.images()];
    const [item] = list.splice(i, 1);
    list.splice(i + delta, 0, item);
    this.applyOrder(list);
  }

  dropOn(target: number) {
    if (this.dragIndex < 0 || this.dragIndex === target) return;
    this.move(this.dragIndex, target - this.dragIndex);
    this.dragIndex = -1;
  }

  private applyOrder(list: PropertyImage[]) {
    const p = this.saved();
    if (!p) return;
    this.images.set(list);
    this.api.reorderImages(p.id, list.map((x) => x.id)).subscribe({ error: () => this.photoError.set('Renditja nuk u ruajt.') });
  }

  removeImage(img: PropertyImage) {
    const p = this.saved();
    if (!p || !confirm('Ta fshij këtë foto?')) return;
    this.api.deleteImage(p.id, img.id).subscribe(() => this.images.update((x) => x.filter((y) => y.id !== img.id)));
  }
}
