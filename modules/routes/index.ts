import { Router } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import adminRoutes from './admin.routes';
import authRoutes from './auth.routes';
import awardRoutes from './award.routes';
import nominationRoutes from './nomination.routes';

const router = Router();

router.get('/health', (_req, res) => {
  return sendSuccess(res, 200, 'OCAI Awards 2026 API is operational.', {
    service: 'ocai-awards-2026-api',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/awards', awardRoutes);
router.use('/nominations', nominationRoutes);
router.use('/admin', adminRoutes);

export default router;
