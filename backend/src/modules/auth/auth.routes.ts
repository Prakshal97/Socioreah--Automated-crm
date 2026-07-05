import { Router } from 'express';
import * as ctrl from './auth.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { adminOnly } from '../../shared/middleware/rbac.middleware';

const router = Router();

router.post('/login', ctrl.login);
router.get('/me', authenticate, ctrl.getMe);
router.post('/users', authenticate, adminOnly, ctrl.createUser);
router.post('/change-password', authenticate, ctrl.changePassword);

export default router;
