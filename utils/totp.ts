import crypto from 'crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export const generateBase32Secret = (byteLength = 20): string => {
  const bytes = crypto.randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
};

const base32ToBuffer = (secret: string): Buffer => {
  const cleaned = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
};

export const generateTotpAtCounter = (secret: string, counter: number): string => {
  const key = base32ToBuffer(secret);
  const msg = Buffer.alloc(8);
  msg.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  msg.writeUInt32BE(counter >>> 0, 4);

  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 1_000_000;
  return String(otp).padStart(6, '0');
};

export const verifyTotpCode = (
  secret: string,
  token: string,
  windowSteps = 2,
  timestampMs = Date.now()
): boolean => {
  const cleanedToken = token.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanedToken)) return false;

  const currentCounter = Math.floor(timestampMs / 1000 / 30);
  for (let step = -windowSteps; step <= windowSteps; step++) {
    const expected = generateTotpAtCounter(secret, currentCounter + step);
    if (
      crypto.timingSafeEqual(
        Buffer.from(cleanedToken, 'utf8'),
        Buffer.from(expected, 'utf8')
      )
    ) {
      return true;
    }
  }
  return false;
};

export const buildOtpAuthUri = (
  email: string,
  secret: string,
  issuer = 'OCAI Awards 2026'
): string => {
  const label = encodeURIComponent(`${issuer}:${email}`);
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  });
  return `otpauth://totp/${label}?${params.toString()}`;
};

export const generateBackupCodes = (count = 6): string[] => {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const partA = crypto.randomBytes(2).toString('hex').toUpperCase();
    const partB = crypto.randomBytes(2).toString('hex').toUpperCase();
    codes.push(`OCAI-${partA}-${partB}`);
  }
  return codes;
};

export const normalizeBackupCode = (code: string): string =>
  code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

export const hashBackupCode = (code: string): string =>
  crypto.createHash('sha256').update(normalizeBackupCode(code)).digest('hex');
