import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { authRateLimiter } from '../../middlewares/security.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  changePasswordSchema,
  disable2faSchema,
  forgotPasswordSchema,
  loginSchema,
  recover2faSchema,
  regenerateBackupCodesSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verify2faLoginSchema,
  verifyTotpCodeSchema,
} from '../validators/auth.validator';

const router = Router();

router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post(
  '/forgot-password',
  authRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);
router.post(
  '/2fa/verify-login',
  authRateLimiter,
  validate(verify2faLoginSchema),
  authController.verify2faLogin
);
router.post(
  '/2fa/recover',
  authRateLimiter,
  validate(recover2faSchema),
  authController.recover2fa
);

router.get('/me', authenticate, authController.getMe);
router.patch('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.patch('/password', authenticate, validate(changePasswordSchema), authController.changePassword);
router.post('/2fa/setup', authenticate, authController.setup2fa);
router.post('/2fa/enable', authenticate, validate(verifyTotpCodeSchema), authController.enable2fa);
router.post('/2fa/disable', authenticate, validate(disable2faSchema), authController.disable2fa);
router.post(
  '/2fa/backup-codes',
  authenticate,
  validate(regenerateBackupCodesSchema),
  authController.regenerateBackupCodes
);

export default router;
