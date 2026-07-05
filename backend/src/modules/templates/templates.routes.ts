import { Router } from 'express';
import * as ctrl from './templates.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.getTemplates);
router.post('/', ctrl.createTemplate);
router.get('/variables', ctrl.getTemplateVariables);
router.get('/:id', ctrl.getTemplateById);
router.put('/:id', ctrl.updateTemplate);
router.delete('/:id', ctrl.deleteTemplate);
router.post('/:id/duplicate', ctrl.duplicateTemplate);

export default router;
