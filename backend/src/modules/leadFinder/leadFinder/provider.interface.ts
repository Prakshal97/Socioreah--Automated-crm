export interface LeadSearchRequest {
  query: string;
  city?: string;
  specialization?: string;
  limit?: number;
}

export interface RawLeadData {
  doctorName: string;
  clinicName?: string;
  specialization?: string;
  city?: string;
  state?: string;
  country?: string;
  phone?: string;
  email?: string;
  website?: string;
  googleRating?: number;
  reviews?: number;
  address?: string;
  mapsUrl?: string;
  searchQuery?: string;
  provider: string;
  placeId?: string;
  businessStatus?: string;
}

export interface LeadProvider {
  name: string;
  search(request: LeadSearchRequest): Promise<RawLeadData[]>;
}
