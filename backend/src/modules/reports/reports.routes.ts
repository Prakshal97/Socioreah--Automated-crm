import { Router } from 'express';
import * as ctrl from './reports.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/leads', ctrl.exportLeads);
router.get('/campaigns', ctrl.exportCampaignReport);
router.get('/summary', ctrl.getReportSummary);

export default router;
