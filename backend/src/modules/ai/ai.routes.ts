import { Router } from 'express';
import * as ctrl from './ai.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { adminOrManager } from '../../shared/middleware/rbac.middleware';

const router = Router();

router.post('/generate-email', authenticate, ctrl.generateEmail);
router.post('/score-lead', authenticate, ctrl.scoreLeadOpportunities);
router.get('/test-connection', authenticate, adminOrManager, ctrl.testConnection);
router.get('/config', authenticate, adminOrManager, ctrl.getOpenAIConfig);
router.post('/config', authenticate, adminOrManager, ctrl.saveOpenAIConfig);

export default router;
