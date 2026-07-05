/**
 * WhatsApp Routes
 */

import { Router } from 'express';
import * as ctrl from './whatsapp.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.post('/generate', ctrl.generate);
router.post('/bulk-generate', ctrl.bulkGenerate);
router.get('/analytics', ctrl.getAnalytics);
router.get('/lead/:leadId', ctrl.getByLead);
router.patch('/:id/opened', ctrl.markOpened);
router.patch('/:id/copied', ctrl.markCopied);
router.patch('/:id/confirm-sent', ctrl.confirmSent);
router.patch('/:id/reply-status', ctrl.setReplyStatus);

export default router;
