import type { NextFunction, Request, Response } from 'express';
import { verifyAuthToken } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.header('authorization') ?? '';
  if (!header.toLowerCase().startsWith('bearer ')) {
    res.status(401).json({ message: 'Não autenticado.' });
    return;
  }

  const token = header.slice(7).trim();
  if (!token) {
    res.status(401).json({ message: 'Não autenticado.' });
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    const userId = Number(payload.sub);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(401).json({ message: 'Não autenticado.' });
      return;
    }

    req.authUser = user;
    req.authToken = { jti: payload.jti, exp: payload.exp };
    next();
  } catch {
    res.status(401).json({ message: 'Token inválido ou expirado.' });
  }
}

export function requireMediador(req: Request, res: Response, next: NextFunction): void {
  if (String(req.authUser?.user_type ?? '') !== '1') {
    res.status(403).json({ message: 'Usuário não autorizado.' });
    return;
  }
  next();
}
