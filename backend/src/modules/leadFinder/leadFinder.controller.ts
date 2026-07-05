import { Request, Response } from 'express';
import { LeadFinderService } from './leadFinder/leadFinder.service';

export const discoverLeads = async (req: Request, res: Response) => {
  try {
    const { query, city, specialization, limit } = req.body;
    
    if (!query && !specialization) {
      res.status(400).json({ error: 'Query or specialization is required' });
      return;
    }

    const leads = await LeadFinderService.discoverLeads({
      query,
      city,
      specialization,
      limit: limit ? parseInt(limit) : 5,
    });

    res.status(200).json({
      message: `Discovered ${leads.length} leads and queued them for analysis.`,
      leads,
    });
  } catch (error) {
    console.error('Discover Leads Error:', error);
    res.status(500).json({ error: 'Failed to discover leads' });
  }
};

export const getLeads = async (req: Request, res: Response) => {
  try {
    const data = await LeadFinderService.getLeads(req.query);
    res.status(200).json(data);
  } catch (error) {
    console.error('Get Leads Error:', error);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
};

export const getLeadProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const lead = await LeadFinderService.getLeadProfile(id);
    res.status(200).json(lead);
  } catch (error) {
    console.error('Get Lead Profile Error:', error);
    res.status(404).json({ error: 'Lead not found' });
  }
};
