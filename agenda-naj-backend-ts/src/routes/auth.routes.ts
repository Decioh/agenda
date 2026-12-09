import { Router } from 'express';
import { hashPassword, revokeToken, signAuthToken, verifyPassword } from '../lib/auth.js';
import { ValidationError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { serializeUser } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { loginSchema, registerSchema } from '../schemas/validation.js';

export const authRouter = Router();

authRouter.post('/auth/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });

    if (!user || !(await verifyPassword(data.password, user.password))) {
      throw new ValidationError({ email: ['Credenciais inválidas.'] }, 'Credenciais inválidas.');
    }

    const serialized = serializeUser(user);
    const token = signAuthToken(user.id, serialized.user_type);

    res.json({ user: serialized, token });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new ValidationError({ email: ['E-mail já cadastrado.'] }, 'E-mail já cadastrado.');
    }

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        cpf: data.cpf,
        telefone: data.telefone,
        password: await hashPassword(data.password),
        status: '1',
        user_type: '2',
      },
    });

    const serialized = serializeUser(user);
    const token = signAuthToken(user.id, serialized.user_type);

    res.status(201).json({ user: serialized, token });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/auth/me', requireAuth, (req, res) => {
  res.json(serializeUser(req.authUser!));
});

authRouter.get('/user', requireAuth, (req, res) => {
  res.json(serializeUser(req.authUser!));
});

authRouter.post('/auth/logout', requireAuth, (req, res) => {
  if (req.authToken?.jti) {
    revokeToken(req.authToken.jti, req.authToken.exp);
  }
  res.status(204).send();
});
