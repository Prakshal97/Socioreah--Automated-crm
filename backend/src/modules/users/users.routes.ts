import { Router } from 'express';
import * as ctrl from './users.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { adminOnly, adminOrManager } from '../../shared/middleware/rbac.middleware';

const router = Router();
router.use(authenticate);

router.get('/', adminOrManager, ctrl.getUsers);
router.get('/notifications', ctrl.getNotifications);
router.put('/profile', ctrl.updateProfile);
router.patch('/notifications/read', ctrl.markNotificationRead);
router.patch('/notifications/:id/read', ctrl.markNotificationRead);
router.get('/:id', adminOrManager, ctrl.getUserById);
router.put('/:id', adminOnly, ctrl.updateUser);
router.patch('/:id/status', adminOnly, ctrl.toggleUserStatus);
router.delete('/:id', adminOnly, ctrl.deleteUser);

export default router;
