import { Router } from 'express';
import * as ctrl from './settings.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { adminOrManager } from '../../shared/middleware/rbac.middleware';

const router = Router();
router.use(authenticate, adminOrManager);

router.get('/smtp', ctrl.getSMTPConfigs);
router.post('/smtp', ctrl.createSMTPConfig);
router.post('/smtp/test', ctrl.testSMTP);
router.post('/smtp/send-test', ctrl.sendSMTPTestEmail);
router.put('/smtp/:id', ctrl.updateSMTPConfig);
router.delete('/smtp/:id', ctrl.deleteSMTPConfig);

export default router;
