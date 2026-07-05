import { PrismaClient } from '@prisma/client';
import { LeadProvider, LeadSearchRequest } from './provider.interface';
import { MockProvider } from './mock.provider';
import { GooglePlacesProvider } from './googlePlaces.provider';
import { JobQueueService } from './jobQueue.service';

const prisma = new PrismaClient();

export class LeadFinderService {
  private static provider: LeadProvider = new GooglePlacesProvider();

  /**
   * Sets the provider (for future expansion beyond MockProvider)
   */
  static setProvider(provider: LeadProvider) {
    this.provider = provider;
  }

  /**
   * Discovers new leads and queues them for analysis
   */
  static async discoverLeads(request: LeadSearchRequest) {
    const rawLeads = await this.provider.search(request);
    const savedLeads = [];

    for (const leadData of rawLeads) {
      // 1. Filter Criteria
      if (leadData.googleRating === undefined || leadData.googleRating < 4.2) continue;
      if (leadData.reviews === undefined || leadData.reviews < 80) continue;
      if (leadData.businessStatus === 'CLOSED_PERMANENTLY' || leadData.businessStatus === 'CLOSED_TEMPORARILY') continue;
      
      const isCorporateChain = /apollo|fortis|max|government|municipal|hospital/i.test(leadData.doctorName);
      if (isCorporateChain) continue;

      // 2. Deduplication
      let existingLead = null;
      if (leadData.placeId) {
        existingLead = await prisma.leadDiscovery.findUnique({ where: { placeId: leadData.placeId } });
      } else if (leadData.email) {
        existingLead = await prisma.leadDiscovery.findFirst({ where: { email: leadData.email } });
      }

      if (!existingLead && leadData.phone) {
        existingLead = await prisma.leadDiscovery.findFirst({ where: { phone: leadData.phone } });
      }

      if (!existingLead) {
        const savedLead = await prisma.leadDiscovery.create({
          data: {
            placeId: leadData.placeId,
            doctorName: leadData.doctorName,
            clinicName: leadData.clinicName,
            specialization: leadData.specialization,
            city: leadData.city,
            state: leadData.state,
            country: leadData.country,
            phone: leadData.phone,
            email: leadData.email,
            website: leadData.website,
            googleRating: leadData.googleRating,
            reviews: leadData.reviews,
            address: leadData.address,
            mapsUrl: leadData.mapsUrl,
            searchQuery: leadData.searchQuery,
            provider: leadData.provider,
            status: 'DISCOVERED',
          },
        });
        
        savedLeads.push(savedLead);
        
        // Queue for deterministic enrichment first, instead of jumping to AI
        await JobQueueService.enqueueWebsiteStatusCheck(savedLead.id);
      }
    }

    return savedLeads;
  }

  /**
   * Retrieves all discovered leads with pagination and filters
   */
  static async getLeads(query: any = {}) {
    const { status, limit = 50, offset = 0 } = query;

    const where: any = {};
    if (status) where.status = status;

    const [total, leads] = await Promise.all([
      prisma.leadDiscovery.count({ where }),
      prisma.leadDiscovery.findMany({
        where,
        take: Number(limit),
        skip: Number(offset),
        orderBy: { createdAt: 'desc' },
        include: {
          analysis: true,
          websiteAudits: { orderBy: { createdAt: 'desc' }, take: 1 },
          socialAudit: true,
          googleAudit: true,
        },
      }),
    ]);

    return { total, leads };
  }
  
  /**
   * Gets a single lead profile with all insights
   */
  static async getLeadProfile(id: string) {
    const lead = await prisma.leadDiscovery.findUnique({
      where: { id },
      include: {
        analysis: true,
        websiteAudits: { orderBy: { createdAt: 'desc' }, take: 1 },
        socialAudit: true,
        googleAudit: true,
        scoreHistory: { orderBy: { createdAt: 'desc' } },
        backgroundJobs: { orderBy: { createdAt: 'desc' } }
      }
    });
    
    if (!lead) throw new Error('Lead not found');
    return lead;
  }
}
