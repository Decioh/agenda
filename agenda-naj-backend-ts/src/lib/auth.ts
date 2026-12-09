import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config.js';

export interface AuthTokenPayload {
  sub: string;
  jti: string;
  user_type: '1' | '2';
  exp?: number;
}

// Revogação em memória (instância única; perdida ao reiniciar).
const revokedTokens = new Map<string, number>();

export function normalizeLaravelBcrypt(hash: string): string {
  return hash.startsWith('$2y$') ? `$2b$${hash.slice(4)}` : hash;
}

export async function verifyPassword(plain: string, storedHash: string): Promise<boolean> {
  return bcrypt.compare(plain, normalizeLaravelBcrypt(storedHash));
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export function signAuthToken(userId: number, userType: '1' | '2'): string {
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      sub: String(userId),
      jti,
      user_type: userType,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    },
  );
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  pruneRevokedTokens();
  const decoded = jwt.verify(token, config.jwtSecret) as AuthTokenPayload;
  if (!decoded.sub || !decoded.jti || revokedTokens.has(decoded.jti)) {
    throw new Error('Token revogado ou inválido.');
  }
  return decoded;
}

export function revokeToken(jti: string, expSeconds?: number): void {
  const expiresAtMs = expSeconds ? expSeconds * 1000 : Date.now() + 24 * 60 * 60 * 1000;
  revokedTokens.set(jti, expiresAtMs);
}

function pruneRevokedTokens(): void {
  const now = Date.now();
  for (const [jti, expMs] of revokedTokens.entries()) {
    if (expMs <= now) {
      revokedTokens.delete(jti);
    }
  }
}
