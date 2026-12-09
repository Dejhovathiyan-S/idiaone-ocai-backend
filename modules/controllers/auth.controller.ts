import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerUser(req.body);
  return sendSuccess(res, 201, 'Account registered successfully.', result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body);
  if ('requires2FA' in result && result.requires2FA) {
    return sendSuccess(res, 200, 'Two-factor verification required.', result);
  }
  return sendSuccess(res, 200, 'Authentication successful.', result);
});

export const verify2faLogin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.verifyTwoFactorLogin(req.body.tempToken, req.body.code);
  return sendSuccess(res, 200, 'Two-factor authentication verified.', result);
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getUserProfile(req.user!.userId);
  return sendSuccess(res, 200, 'Profile fetched successfully.', { user });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.updateUserProfile(req.user!.userId, req.body);
  return sendSuccess(res, 200, 'Profile updated successfully.', { user });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.changeUserPassword(
    req.user!.userId,
    req.body.currentPassword,
    req.body.newPassword
  );
  return sendSuccess(res, 200, 'Password updated successfully.');
});

export const setup2fa = asyncHandler(async (req: Request, res: Response) => {
  const setup = await authService.setupTwoFactor(req.user!.userId);
  return sendSuccess(res, 200, '2FA secret generated. Scan QR code to verify.', setup);
});

export const enable2fa = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.enableTwoFactor(req.user!.userId, req.body.code);
  return sendSuccess(res, 200, 'Two-factor authentication enabled.', result);
});

export const disable2fa = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.disableTwoFactor(req.user!.userId, req.body.password);
  return sendSuccess(res, 200, 'Two-factor authentication disabled.', { user });
});

export const regenerateBackupCodes = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.regenerateBackupCodes(req.user!.userId, req.body.password);
  return sendSuccess(res, 200, 'New one-time backup recovery codes generated.', result);
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.requestPasswordReset(req.body.email, req.body.mobile);
  return sendSuccess(res, 200, 'Identity verified. Reset token issued for 15 minutes.', result);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resetPasswordWithToken(
    req.body.resetToken,
    req.body.newPassword,
    req.body.disable2fa
  );
  return sendSuccess(res, 200, 'Password has been reset successfully.', result);
});

export const recover2fa = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.recoverTwoFactorLogin(
    req.body.tempToken,
    req.body.password,
    req.body.mobile
  );
  return sendSuccess(res, 200, '2FA disabled and session authenticated.', result);
});
