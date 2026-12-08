import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { authRateLimiter } from '../../middlewares/security.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  changePasswordSchema,
  disable2faSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
  verify2faLoginSchema,
  verifyTotpCodeSchema,
} from '../validators/auth.validator';

const router = Router();

router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post(
  '/2fa/verify-login',
  authRateLimiter,
  validate(verify2faLoginSchema),
  authController.verify2faLogin
);

router.get('/me', authenticate, authController.getMe);
router.patch('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.patch('/password', authenticate, validate(changePasswordSchema), authController.changePassword);
router.post('/2fa/setup', authenticate, authController.setup2fa);
router.post('/2fa/enable', authenticate, validate(verifyTotpCodeSchema), authController.enable2fa);
router.post('/2fa/disable', authenticate, validate(disable2faSchema), authController.disable2fa);

export default router;
