import { Router } from 'express';
import {
  DIAS_SEMANA,
  endOfLocalDay,
  formatDateTimeSql,
  parseLocalDateTime,
  startOfLocalDay,
} from '../lib/dates.js';
import { HttpError, ValidationError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { calendarActionSchema } from '../schemas/validation.js';

export const calendarioRouter = Router();

calendarioRouter.use(requireAuth);

calendarioRouter.get('/calendario', async (req, res, next) => {
  try {
    const startRaw = typeof req.query.start === 'string' ? req.query.start : '';
    const endRaw = typeof req.query.end === 'string' ? req.query.end : '';

    const startDate = startRaw ? parseLocalDateTime(startRaw) : null;
    const endDate = endRaw ? parseLocalDateTime(endRaw) : null;

    const rows = await prisma.agenda.findMany({
      where: {
        ...(startDate ? { start: { gte: startOfLocalDay(startDate) } } : {}),
        ...(endDate ? { end: { lte: endOfLocalDay(endDate) } } : {}),
      },
      orderBy: { start: 'asc' },
      select: {
        id: true,
        assistido_id: true,
        start: true,
        end: true,
      },
    });

    res.json(
      rows.map((ev) => ({
        id: ev.id,
        assistido_id: ev.assistido_id,
        start: formatDateTimeSql(ev.start),
        end: formatDateTimeSql(ev.end),
      })),
    );
  } catch (err) {
    next(err);
  }
});

calendarioRouter.post('/calendario/action', async (req, res, next) => {
  try {
    const data = calendarActionSchema.parse(req.body);

    if (data.assistido_id !== null) {
      const exists = await prisma.assistido.findUnique({ where: { id: data.assistido_id } });
      if (!exists) {
        throw new ValidationError({ assistido_id: ['Assistido não encontrado.'] });
      }
    }

    if (data.type === 'add') {
      const start = parseLocalDateTime(data.start!)!;
      const end = parseLocalDateTime(data.end!)!;
      const dur = Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000));

      const created = await prisma.agenda.create({
        data: {
          assistido_id: data.assistido_id,
          start,
          end,
          dia: DIAS_SEMANA[start.getDay()],
          dur,
          vag_h: 1,
          Status: data.assistido_id ? 1 : 0,
          user_id: req.authUser!.id,
        },
      });

      res.status(201).json({
        id: created.id,
        assistido_id: created.assistido_id,
        start: formatDateTimeSql(created.start),
        end: formatDateTimeSql(created.end),
      });
      return;
    }

    const existing = await prisma.agenda.findUnique({ where: { id: data.id! } });
    if (!existing) {
      throw new ValidationError({ id: ['Agendamento não encontrado.'] });
    }

    if (data.type === 'update') {
      const start = parseLocalDateTime(data.start!)!;
      const end = parseLocalDateTime(data.end!)!;
      const dur = Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000));

      const updated = await prisma.agenda.update({
        where: { id: existing.id },
        data: {
          assistido_id: data.assistido_id,
          start,
          end,
          dia: DIAS_SEMANA[start.getDay()],
          dur,
        },
      });

      res.json({
        id: updated.id,
        assistido_id: updated.assistido_id,
        start: formatDateTimeSql(updated.start),
        end: formatDateTimeSql(updated.end),
      });
      return;
    }

    if (!existing.id) {
      throw new HttpError(404, 'Agendamento não encontrado.');
    }

    await prisma.agenda.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
