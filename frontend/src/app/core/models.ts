export type ListingType = 'Sale' | 'Rent';
export type PropertyType = 'Apartment' | 'House' | 'Villa' | 'Office' | 'Commercial' | 'Land' | 'Garage';
export type ListingStatus = 'Draft' | 'Active' | 'Reserved' | 'Sold' | 'Rented';
export type InquiryType = 'Contact' | 'Viewing';

export const PROPERTY_TYPES: PropertyType[] = ['Apartment', 'House', 'Villa', 'Office', 'Commercial', 'Land', 'Garage'];
export const STATUSES: ListingStatus[] = ['Draft', 'Active', 'Reserved', 'Sold', 'Rented'];
export const CITIES = ['Prishtina', 'Prizren', 'Peja', 'Ferizaj', 'Gjakova', 'Mitrovica', 'Gjilan', 'Podujeva', 'Vushtrri', 'Fushë Kosova'];

export interface PagedResult<T> { items: T[]; total: number; page: number; pageSize: number; }

export interface PropertyCard {
  id: number; slug: string; title: string; titleEn: string | null;
  listingType: ListingType; propertyType: PropertyType; status: ListingStatus;
  price: number; previousPrice: number | null; areaM2: number; pricePerM2: number;
  bedrooms: number; bathrooms: number; floor: number | null;
  city: string; neighborhood: string | null; latitude: number | null; longitude: number | null;
  isVerified: boolean; ownershipChecked: boolean; isFeatured: boolean;
  coverImage: string | null; imageCount: number; hasVideo: boolean; createdAt: string;
  areaAvgPricePerM2: number | null; priceVsAreaPercent: number | null;
}

export interface PropertyImage { id: number; url: string; sortOrder: number; }

export interface PropertyDetail extends Omit<PropertyCard, 'coverImage' | 'imageCount' | 'hasVideo'> {
  description: string; descriptionEn: string | null;
  totalFloors: number | null; yearBuilt: number | null;
  hasElevator: boolean; hasParking: boolean; isFurnished: boolean;
  address: string | null; verifiedAt: string | null;
  features: string[]; videoUrl: string | null; virtualTourUrl: string | null;
  images: PropertyImage[]; updatedAt: string; comparableCount: number;
}

export interface CityStat { city: string; count: number; avgPricePerM2: number; }
export interface SiteStats { activeListings: number; verifiedPercent: number; avgPricePerM2: number | null; topCity: string | null; newThisWeek: number; }
export interface ContactInfo { companyName: string; phone: string; whatsApp: string; email: string; address: string; }

export interface PropertyQuery {
  listingType?: ListingType; propertyType?: PropertyType; city?: string; neighborhood?: string; q?: string;
  minPrice?: number; maxPrice?: number; minBedrooms?: number; minArea?: number;
  verifiedOnly?: boolean; featured?: boolean; priceDropped?: boolean; bounds?: string; ids?: string;
  sort?: string; page?: number; pageSize?: number;
}

export interface InquiryRequest {
  propertyId?: number | null; type: InquiryType; name: string; phone: string; email?: string | null;
  message?: string | null; preferredDate?: string | null; website?: string;
}

export interface Inquiry {
  id: number; type: InquiryType; name: string; phone: string; email: string | null; message: string | null;
  preferredDate: string | null; isHandled: boolean; createdAt: string;
  propertyId: number | null; propertyTitle: string | null; propertySlug: string | null;
}

export interface AdminPropertyRow {
  id: number; slug: string; title: string; listingType: ListingType; propertyType: PropertyType; status: ListingStatus;
  price: number; areaM2: number; city: string; neighborhood: string | null; isVerified: boolean; isFeatured: boolean;
  coverImage: string | null; imageCount: number; openInquiries: number; updatedAt: string;
}

export interface Dashboard { active: number; drafts: number; soldOrRented: number; openInquiries: number; inquiriesThisWeek: number; latestInquiries: Inquiry[]; }

export interface PropertyUpsert {
  title: string; titleEn: string | null; description: string; descriptionEn: string | null;
  listingType: ListingType; propertyType: PropertyType; status: ListingStatus;
  price: number; areaM2: number; bedrooms: number; bathrooms: number;
  floor: number | null; totalFloors: number | null; yearBuilt: number | null;
  hasElevator: boolean; hasParking: boolean; isFurnished: boolean;
  city: string; neighborhood: string | null; address: string | null; latitude: number | null; longitude: number | null;
  isVerified: boolean; ownershipChecked: boolean; isFeatured: boolean;
  features: string[]; videoUrl: string | null; virtualTourUrl: string | null;
}
