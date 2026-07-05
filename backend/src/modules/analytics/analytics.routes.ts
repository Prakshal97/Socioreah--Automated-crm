import { Router } from 'express';
import * as ctrl from './analytics.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/overview', ctrl.getDashboardOverview);
router.get('/leads-per-month', ctrl.getLeadsPerMonth);
router.get('/emails-per-week', ctrl.getEmailsPerWeek);
router.get('/pipeline-distribution', ctrl.getPipelineDistribution);
router.get('/campaign-performance', ctrl.getCampaignPerformance);
router.get('/recent-activity', ctrl.getRecentActivity);
router.get('/upcoming-followups', ctrl.getUpcomingFollowUps);

export default router;
