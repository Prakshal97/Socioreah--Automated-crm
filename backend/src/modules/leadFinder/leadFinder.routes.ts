import { Router } from 'express';
import { discoverLeads, getLeads, getLeadProfile } from './leadFinder.controller';

const router = Router();

router.post('/discover', discoverLeads);
router.get('/', getLeads);
router.get('/:id', getLeadProfile);

export default router;
