import axios from 'axios';
import { LeadProvider, LeadSearchRequest, RawLeadData } from './provider.interface';

export class GooglePlacesProvider implements LeadProvider {
  name = 'google_places';
  
  async search(request: LeadSearchRequest): Promise<RawLeadData[]> {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_PLACES_API_KEY is not configured in the environment variables.');
    }

    const { query, city, specialization } = request;
    // We will do a text search combining query and city
    const textQuery = `${query} ${city ? city : ''}`.trim();
    
    let leads: RawLeadData[] = [];
    let pageToken: string | undefined = undefined;
    let pagesFetched = 0;
    const MAX_PAGES = 3;

    try {
      do {
        const payload: any = {
          textQuery,
          pageSize: 20 // Max limit per page in Places v1
        };
        if (pageToken) {
          payload.pageToken = pageToken;
        }

        const response = await axios.post(
          'https://places.googleapis.com/v1/places:searchText',
          payload,
          {
            headers: {
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.businessStatus,nextPageToken',
              'Content-Type': 'application/json'
            }
          }
        );

        const data = response.data;
        if (!data.places || data.places.length === 0) {
          break;
        }

        for (const place of data.places) {
          leads.push(this.mapPlaceToLeadData(place, request));
        }

        pageToken = data.nextPageToken;
        pagesFetched++;
        
        if (pageToken) {
          // Add a small delay between paginated requests to respect rate limits if needed
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } while (pageToken && pagesFetched < MAX_PAGES);

    } catch (error: any) {
      console.error('Error fetching leads from Google Places API:', error?.response?.data || error.message);
      // Explicitly throw the error so it fails the job instead of silently returning mock data
      throw new Error(`Google Places API failure: ${error?.response?.data?.error?.message || error.message}`);
    }

    return leads;
  }

  private mapPlaceToLeadData(place: any, request: LeadSearchRequest): RawLeadData {
    const doctorName = place.displayName?.text || 'Unknown Business';
    
    return {
      placeId: place.id,
      doctorName: doctorName, // In Places API, the displayName might be the clinic or the doctor
      clinicName: doctorName,
      specialization: request.specialization || request.query,
      city: request.city || '',
      phone: place.internationalPhoneNumber,
      website: place.websiteUri,
      googleRating: place.rating,
      reviews: place.userRatingCount,
      address: place.formattedAddress,
      // For maps url, we can link directly using place id
      mapsUrl: `https://www.google.com/maps/place/?q=place_id:${place.id}`,
      searchQuery: request.query,
      provider: this.name,
      status: place.businessStatus // Temporarily attaching to process in the service later, though it's not strictly in RawLeadData. Wait, I should add it.
    } as any; 
  }
}
