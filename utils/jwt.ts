import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export type UserRole = 'user' | 'admin';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
  purpose?: 'auth' | '2fa_pending' | 'password_reset';
}

export const signToken = (payload: Omit<JwtPayload, 'purpose'>): string => {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    issuer: 'ocai-awards-2026',
  };
  return jwt.sign({ ...payload, purpose: 'auth' }, env.jwtSecret, options);
};

export const verifyToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'ocai-awards-2026',
  }) as JwtPayload;

  if (decoded.purpose !== 'auth') {
    throw new Error('Invalid session token purpose');
  }
  return decoded;
};

export const signTemp2faToken = (userId: string, email: string): string => {
  return jwt.sign(
    { userId, email, role: 'user', name: '', purpose: '2fa_pending' },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '5m', issuer: 'ocai-awards-2026' }
  );
};

export const verifyTemp2faToken = (token: string): { userId: string; email: string } => {
  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'ocai-awards-2026',
  }) as JwtPayload;

  if (decoded.purpose !== '2fa_pending') {
    throw new Error('Invalid 2FA session token');
  }
  return { userId: decoded.userId, email: decoded.email };
};

export const signPasswordResetToken = (userId: string, email: string): string => {
  return jwt.sign(
    { userId, email, role: 'user', name: '', purpose: 'password_reset' },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '15m', issuer: 'ocai-awards-2026' }
  );
};

export const verifyPasswordResetToken = (token: string): { userId: string; email: string } => {
  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'ocai-awards-2026',
  }) as JwtPayload;

  if (decoded.purpose !== 'password_reset') {
    throw new Error('Invalid password reset token');
  }
  return { userId: decoded.userId, email: decoded.email };
};
