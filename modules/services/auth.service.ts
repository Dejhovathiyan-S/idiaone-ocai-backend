import { IUser, User } from '../../model/User.model';
import { AppError } from '../../utils/AppError';
import { signTemp2faToken, signToken, verifyTemp2faToken } from '../../utils/jwt';
import {
  buildOtpAuthUri,
  generateBackupCodes,
  generateBase32Secret,
  hashBackupCode,
  verifyTotpCode,
} from '../../utils/totp';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  mobile: string;
  organization?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UserProfileDto {
  id: string;
  name: string;
  email: string;
  mobile: string;
  organization: string;
  role: IUser['role'];
  twoFactorEnabled: boolean;
  createdAt: Date;
}

export interface AuthResult {
  token: string;
  user: UserProfileDto;
  requires2FA?: false;
}

export interface TwoFactorChallengeResult {
  requires2FA: true;
  tempToken: string;
}

const formatUserPayload = (user: IUser): UserProfileDto => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  mobile: user.mobile,
  organization: user.organization || '',
  role: user.role,
  twoFactorEnabled: Boolean(user.twoFactorEnabled),
  createdAt: user.createdAt,
});

export const registerUser = async (input: RegisterInput): Promise<AuthResult> => {
  const existing = await User.findOne({ email: input.email.toLowerCase().trim() });
  if (existing) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase().trim(),
    password: input.password,
    mobile: input.mobile,
    organization: input.organization || '',
    role: 'user',
  });

  const token = signToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name,
  });

  return {
    token,
    user: formatUserPayload(user),
  };
};

export const loginUser = async (
  input: LoginInput
): Promise<AuthResult | TwoFactorChallengeResult> => {
  const user = await User.findOne({ email: input.email.toLowerCase().trim() }).select(
    '+password'
  );

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(input.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.twoFactorEnabled) {
    const tempToken = signTemp2faToken(user._id.toString(), user.email);
    return {
      requires2FA: true,
      tempToken,
    };
  }

  const token = signToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name,
  });

  return {
    token,
    user: formatUserPayload(user),
  };
};

export const verifyTwoFactorLogin = async (
  tempToken: string,
  code: string
): Promise<AuthResult> => {
  let decoded: { userId: string; email: string };
  try {
    decoded = verifyTemp2faToken(tempToken);
  } catch {
    throw new AppError('2FA session expired. Please sign in again.', 401, 'INVALID_2FA_TOKEN');
  }

  const user = await User.findById(decoded.userId).select(
    '+twoFactorSecret +twoFactorBackupCodes'
  );
  if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
    throw new AppError('Two-factor authentication is not active for this account.', 400, 'TWO_FA_INACTIVE');
  }

  const isTotpValid = verifyTotpCode(user.twoFactorSecret, code);
  let isBackupValid = false;

  if (!isTotpValid && user.twoFactorBackupCodes && user.twoFactorBackupCodes.length > 0) {
    const hashed = hashBackupCode(code);
    const idx = user.twoFactorBackupCodes.indexOf(hashed);
    if (idx !== -1) {
      isBackupValid = true;
      user.twoFactorBackupCodes.splice(idx, 1);
      await user.save();
    }
  }

  if (!isTotpValid && !isBackupValid) {
    throw new AppError('Invalid 2FA authenticator or backup code.', 401, 'INVALID_2FA_CODE');
  }

  const token = signToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name,
  });

  return {
    token,
    user: formatUserPayload(user),
  };
};

export const getUserProfile = async (userId: string): Promise<UserProfileDto> => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }
  return formatUserPayload(user);
};

export const updateUserProfile = async (
  userId: string,
  input: { name: string; mobile: string; organization?: string }
): Promise<UserProfileDto> => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  user.name = input.name.trim();
  user.mobile = input.mobile.trim();
  user.organization = (input.organization || '').trim();
  await user.save();

  return formatUserPayload(user);
};

export const changeUserPassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 401, 'INVALID_PASSWORD');
  }

  user.password = newPassword;
  await user.save();
};

export const setupTwoFactor = async (userId: string) => {
  const user = await User.findById(userId).select('+twoFactorTempSecret');
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  const secret = generateBase32Secret(20);
  user.twoFactorTempSecret = secret;
  await user.save();

  return {
    secret,
    otpauthUrl: buildOtpAuthUri(user.email, secret, 'OCAI Awards 2026'),
  };
};

export const enableTwoFactor = async (userId: string, code: string) => {
  const user = await User.findById(userId).select(
    '+twoFactorTempSecret +twoFactorSecret +twoFactorBackupCodes'
  );
  if (!user || !user.twoFactorTempSecret) {
    throw new AppError(
      'Please initiate 2FA setup first before verifying a code.',
      400,
      'TWO_FA_SETUP_REQUIRED'
    );
  }

  const valid = verifyTotpCode(user.twoFactorTempSecret, code);
  if (!valid) {
    throw new AppError('Invalid 6-digit authenticator code.', 400, 'INVALID_2FA_CODE');
  }

  const backupCodes = generateBackupCodes(6);
  user.twoFactorEnabled = true;
  user.twoFactorSecret = user.twoFactorTempSecret;
  user.twoFactorTempSecret = undefined;
  user.twoFactorBackupCodes = backupCodes.map(hashBackupCode);
  await user.save();

  return {
    user: formatUserPayload(user),
    backupCodes,
  };
};

export const disableTwoFactor = async (userId: string, password: string) => {
  const user = await User.findById(userId).select(
    '+password +twoFactorSecret +twoFactorTempSecret +twoFactorBackupCodes'
  );
  if (!user) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    throw new AppError('Password confirmation failed.', 401, 'INVALID_PASSWORD');
  }

  user.twoFactorEnabled = false;
  user.twoFactorSecret = undefined;
  user.twoFactorTempSecret = undefined;
  user.twoFactorBackupCodes = [];
  await user.save();

  return formatUserPayload(user);
};
