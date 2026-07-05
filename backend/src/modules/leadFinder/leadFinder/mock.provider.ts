import { LeadProvider, LeadSearchRequest, RawLeadData } from './provider.interface';
import { faker } from '@faker-js/faker';

export class MockProvider implements LeadProvider {
  name = 'mock';

  async search(request: LeadSearchRequest): Promise<RawLeadData[]> {
    const { query, city = 'Mumbai', specialization = 'Dentist', limit = 5 } = request;
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const leads: RawLeadData[] = [];
    
    for (let i = 0; i < limit; i++) {
      // 30% chance of NO website
      const hasWebsite = Math.random() > 0.3;
      
      const doctorFirstName = faker.person.firstName();
      const doctorLastName = faker.person.lastName();
      
      leads.push({
        doctorName: `Dr. ${doctorFirstName} ${doctorLastName}`,
        clinicName: `${doctorLastName} ${specialization} Clinic`,
        specialization,
        city,
        state: 'Maharashtra',
        country: 'India',
        phone: faker.phone.number({ style: 'national' }),
        email: `dr.${doctorFirstName.toLowerCase()}@example.com`,
        website: hasWebsite ? faker.internet.url() : undefined,
        googleRating: faker.number.float({ min: 3.0, max: 5.0, fractionDigits: 1 }),
        reviews: faker.number.int({ min: 5, max: 500 }),
        address: faker.location.streetAddress(),
        mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(`${doctorLastName} ${specialization} Clinic ${city}`)}`,
        searchQuery: query,
        provider: this.name,
      });
    }
    
    return leads;
  }
}
