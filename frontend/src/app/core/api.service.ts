import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
  AdminPropertyRow, CityStat, ContactInfo, Dashboard, Inquiry, InquiryRequest, PagedResult,
  PropertyCard, PropertyDetail, PropertyImage, PropertyQuery, PropertyUpsert, SiteStats, TypeCount } from './models';

function toParams(q: object): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(q)) {
    if (v !== undefined && v !== null && v !== '' && v !== false) p = p.set(k, String(v));
  }
  return p;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private contact$?: Observable<ContactInfo>;

  // ---- Public ----
  search(q: PropertyQuery) { return this.http.get<PagedResult<PropertyCard>>('/api/properties', { params: toParams(q) }); }
  property(slug: string) { return this.http.get<PropertyDetail>(`/api/properties/${encodeURIComponent(slug)}`); }
  cities(listingType = 'Sale') { return this.http.get<CityStat[]>('/api/meta/cities', { params: { listingType } }); }
  types(listingType = 'Sale') { return this.http.get<TypeCount[]>('/api/meta/types', { params: { listingType } }); }
  stats() { return this.http.get<SiteStats>('/api/meta/stats'); }
  contact() { return (this.contact$ ??= this.http.get<ContactInfo>('/api/meta/contact').pipe(shareReplay(1))); }
  sendInquiry(r: InquiryRequest) { return this.http.post<void>('/api/inquiries', r); }

  // ---- Admin ----
  dashboard() { return this.http.get<Dashboard>('/api/admin/dashboard'); }
  adminProperties(q: PropertyQuery & { status?: string }) {
    return this.http.get<PagedResult<AdminPropertyRow>>('/api/admin/properties', { params: toParams(q) });
  }
  adminProperty(id: number) { return this.http.get<PropertyDetail>(`/api/admin/properties/${id}`); }
  createProperty(body: PropertyUpsert) { return this.http.post<PropertyDetail>('/api/admin/properties', body); }
  updateProperty(id: number, body: PropertyUpsert) { return this.http.put<PropertyDetail>(`/api/admin/properties/${id}`, body); }
  deleteProperty(id: number) { return this.http.delete<void>(`/api/admin/properties/${id}`); }
  uploadImages(id: number, files: File[]) {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f, f.name));
    return this.http.post<PropertyImage[]>(`/api/admin/properties/${id}/images`, fd, { reportProgress: true, observe: 'events' });
  }
  uploadVideo(id: number, file: File) {
    const fd = new FormData();
    fd.append('file', file, file.name);
    return this.http.post<{ url: string }>(`/api/admin/properties/${id}/video`, fd, { reportProgress: true, observe: 'events' });
  }
  deleteVideo(id: number) { return this.http.delete<void>(`/api/admin/properties/${id}/video`); }
  reorderImages(id: number, imageIds: number[]) { return this.http.put<void>(`/api/admin/properties/${id}/images/order`, { imageIds }); }
  deleteImage(id: number, imageId: number) { return this.http.delete<void>(`/api/admin/properties/${id}/images/${imageId}`); }
  inquiries(handled?: boolean, page = 1) {
    return this.http.get<PagedResult<Inquiry>>('/api/admin/inquiries', { params: toParams({ handled, page }) });
  }
  setInquiryHandled(id: number, isHandled: boolean) { return this.http.patch<void>(`/api/admin/inquiries/${id}`, isHandled); }
  deleteInquiry(id: number) { return this.http.delete<void>(`/api/admin/inquiries/${id}`); }
  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<void>('/api/auth/change-password', { currentPassword, newPassword });
  }
}
