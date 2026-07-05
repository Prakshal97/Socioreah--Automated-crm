/**
 * System Routes — public, no auth required
 * Allows the LocalSharing page to poll health without a logged-in session
 */

import { Router } from 'express';
import { getSystemStatus } from './system.controller';

const router = Router();

// Public health endpoint — no auth middleware
router.get('/status', getSystemStatus);

export default router;
