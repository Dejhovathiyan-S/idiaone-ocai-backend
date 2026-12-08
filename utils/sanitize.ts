/**
 * Recursively strips MongoDB operator keys ($..., keys with '.') to prevent
 * NoSQL operator injection, and removes prototype-pollution keys (__proto__, constructor, prototype).
 */
export const sanitizeNoSqlPayload = <T>(input: T): T => {
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeNoSqlPayload(item)) as unknown as T;
  }

  if (input !== null && typeof input === 'object' && !(input instanceof Date)) {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (
        key.startsWith('$') ||
        key.includes('.') ||
        key === '__proto__' ||
        key === 'constructor' ||
        key === 'prototype'
      ) {
        continue;
      }
      clean[key] = sanitizeNoSqlPayload(value);
    }
    return clean as T;
  }

  if (typeof input === 'string') {
    return input.replace(/<\s*\/?\s*script[^>]*>/gi, '').trim() as unknown as T;
  }

  return input;
};

export const escapeRegex = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
