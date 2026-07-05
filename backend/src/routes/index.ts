/**
 * Route Index — Aggregates all API routes
 */

import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import leadsRoutes from '../modules/leads/leads.routes';
import campaignsRoutes from '../modules/campaigns/campaigns.routes';
import templatesRoutes from '../modules/templates/templates.routes';
import aiRoutes from '../modules/ai/ai.routes';
import analyticsRoutes from '../modules/analytics/analytics.routes';
import tasksRoutes from '../modules/tasks/tasks.routes';
import usersRoutes from '../modules/users/users.routes';
import settingsRoutes from '../modules/settings/settings.routes';
import reportsRoutes from '../modules/reports/reports.routes';
import emailsRoutes from '../modules/ai/emails.routes';
import leadFinderRoutes from '../modules/leadFinder/leadFinder.routes';
import whatsappRoutes from '../modules/whatsapp/whatsapp.routes';
import systemRoutes from '../modules/system/system.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/leads', leadsRoutes);
router.use('/campaigns', campaignsRoutes);
router.use('/templates', templatesRoutes);
router.use('/ai', aiRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/tasks', tasksRoutes);
router.use('/users', usersRoutes);
router.use('/settings', settingsRoutes);
router.use('/reports', reportsRoutes);
router.use('/emails', emailsRoutes);
router.use('/lead-finder', leadFinderRoutes);
router.use('/whatsapp', whatsappRoutes);
router.use('/system', systemRoutes);

export default router;
