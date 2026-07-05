import { Router } from 'express';
import * as ctrl from './campaigns.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.getCampaigns);
router.post('/', ctrl.createCampaign);
router.get('/:id', ctrl.getCampaignById);
router.put('/:id', ctrl.updateCampaign);
router.delete('/:id', ctrl.deleteCampaign);
router.post('/:id/send', ctrl.sendCampaign);
router.post('/:id/pause', ctrl.pauseCampaign);
router.post('/:id/leads', ctrl.addLeadsToCampaign);

export default router;
