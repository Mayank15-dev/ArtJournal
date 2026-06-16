import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';

/**
 * Application-level encryption for sensitive entry bodies at rest (mitigation R2).
 * AES-256-GCM. The master key comes from ENTRY_ENCRYPTION_KEY (32+ byte secret);
 * a per-row random salt derives a unique key so identical plaintext differs.
 *
 * Format stored in the `body` column: v1:<saltB64>:<ivB64>:<tagB64>:<cipherB64>
 */
const MASTER = process.env.ENTRY_ENCRYPTION_KEY ?? '';

function deriveKey(salt: Buffer): Buffer {
  if (!MASTER) throw new Error('ENTRY_ENCRYPTION_KEY is not set');
  return scryptSync(MASTER, salt, 32);
}

export function encryptBody(plain: string): string {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = deriveKey(salt);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', salt, iv, tag, enc].map((p) => (typeof p === 'string' ? p : p.toString('base64'))).join(':');
}

export function decryptBody(stored: string): string {
  const [version, saltB64, ivB64, tagB64, dataB64] = stored.split(':');
  if (version !== 'v1') throw new Error('Unsupported ciphertext version');
  const salt = Buffer.from(saltB64!, 'base64');
  const key = deriveKey(salt);
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64!, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64!, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64!, 'base64')), decipher.final()]).toString('utf8');
}
