import { Router } from 'express';
import * as ctrl from './leads.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { adminOrManager } from '../../shared/middleware/rbac.middleware';
import { singleFileUpload } from '../../shared/middleware/upload.middleware';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.getLeads);
router.post('/', ctrl.createLead);
router.get('/pipeline', ctrl.getLeadsByPipelineStage);
router.post('/import', singleFileUpload, ctrl.importLeads);
router.post('/bulk-delete', adminOrManager, ctrl.bulkDeleteLeads);
router.post('/bulk-assign', ctrl.bulkAssignLeads);
router.get('/:id', ctrl.getLeadById);
router.put('/:id', ctrl.updateLead);
router.delete('/:id', adminOrManager, ctrl.deleteLead);
router.patch('/:id/pipeline-stage', ctrl.updatePipelineStage);
router.post('/:id/notes', ctrl.addNote);

export default router;
