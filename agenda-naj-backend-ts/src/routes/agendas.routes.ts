import { Router } from 'express';
import { DIAS_SEMANA, parseLocalDateTime, startOfLocalDay } from '../lib/dates.js';
import { HttpError, parsePositiveId } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import {
  buildPaginatedResponse,
  serializeAgenda,
  serializeAssistido,
  serializeAssistidoAgenda,
} from '../lib/serializers.js';
import { requireAuth, requireMediador } from '../middleware/auth.js';
import { storeAgendaLoteSchema, updateAgendaInfoSchema } from '../schemas/validation.js';

export const agendasRouter = Router();

agendasRouter.use(requireAuth);

agendasRouter.get('/mediacao/agendamentos', requireMediador, async (_req, res, next) => {
  try {
    const agendas = await prisma.agenda.findMany({
      include: { assistido: { select: { id: true, nome: true } } },
      orderBy: [{ start: 'asc' }, { vag_h: 'desc' }],
    });
    res.json(agendas.map(serializeAgenda));
  } catch (err) {
    next(err);
  }
});

agendasRouter.post('/mediacao/agendas', requireMediador, async (req, res, next) => {
  try {
    const data = storeAgendaLoteSchema.parse(req.body);
    const baseStart = parseLocalDateTime(data.start)!;
    const limitDay = startOfLocalDay(parseLocalDateTime(data.fim)!);
    const diasPermitidos = new Set(data.dias);
    const batch: Array<{
      start: Date;
      end: Date;
      dia: string;
      dur: number;
      vag_h: number;
      Status: number;
      user_id: number;
    }> = [];

    for (let vagH = data.vag_h; vagH > 0; vagH--) {
      const cursor = new Date(baseStart.getTime());

      while (startOfLocalDay(cursor).getTime() <= limitDay.getTime()) {
        const dow = cursor.getDay();
        if (diasPermitidos.has(dow)) {
          let slotStart = new Date(cursor.getTime());

          for (let i = 0; i < data.vagas; i++) {
            const slotEnd = new Date(slotStart.getTime() + data.dur * 60 * 1000);
            batch.push({
              start: slotStart,
              end: slotEnd,
              dia: DIAS_SEMANA[dow],
              dur: data.dur,
              vag_h: vagH,
              Status: 0,
              user_id: req.authUser!.id,
            });
            slotStart = slotEnd;
          }
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    if (batch.length > 0) {
      await prisma.agenda.createMany({ data: batch });
    }

    res.status(201).json({ created: batch.length });
  } catch (err) {
    next(err);
  }
});

agendasRouter.patch(
  '/mediacao/agendamentos/:agenda/status',
  requireMediador,
  async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.agenda, 'agenda');
      const agenda = await prisma.agenda.findUnique({ where: { id } });
      if (!agenda) {
        throw new HttpError(404, 'Agenda não encontrada.');
      }

      const nextStatus = agenda.Status === 1 ? 2 : agenda.Status === 2 ? 1 : agenda.Status;
      const updated = await prisma.agenda.update({
        where: { id },
        data: { Status: nextStatus },
        include: { assistido: { select: { id: true, nome: true } } },
      });

      res.json(serializeAgenda(updated));
    } catch (err) {
      next(err);
    }
  },
);

agendasRouter.delete('/mediacao/agendamentos/:agenda', requireMediador, async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.agenda, 'agenda');
    const agenda = await prisma.agenda.findUnique({ where: { id } });
    if (!agenda) {
      throw new HttpError(404, 'Agenda não encontrada.');
    }

    await prisma.agenda.update({
      where: { id },
      data: {
        assistido_id: null,
        info: null,
        Status: 0,
      },
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

agendasRouter.get('/assistidos/:assistido/agendar', async (req, res, next) => {
  try {
    const assistidoId = parsePositiveId(req.params.assistido, 'assistido');
    const assistido = await prisma.assistido.findUnique({ where: { id: assistidoId } });
    if (!assistido) {
      throw new HttpError(404, 'Assistido não encontrado.');
    }

    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const perPage = 350;

    const [total, rows] = await Promise.all([
      prisma.agenda.count(),
      prisma.agenda.findMany({
        orderBy: [{ start: 'asc' }, { vag_h: 'desc' }],
        skip: (page - 1) * perPage,
        take: perPage,
      }),
    ]);

    res.json(
      buildPaginatedResponse(
        rows.map(serializeAgenda),
        total,
        page,
        perPage,
        `/api/assistidos/${assistidoId}/agendar`,
      ),
    );
  } catch (err) {
    next(err);
  }
});

agendasRouter.post('/assistidos/:assistido/agendar/:agenda', async (req, res, next) => {
  try {
    const assistidoId = parsePositiveId(req.params.assistido, 'assistido');
    const agendaId = parsePositiveId(req.params.agenda, 'agenda');

    const [assistido, agenda] = await Promise.all([
      prisma.assistido.findUnique({ where: { id: assistidoId } }),
      prisma.agenda.findUnique({ where: { id: agendaId } }),
    ]);
    if (!assistido || !agenda) {
      throw new HttpError(404, 'Assistido ou agenda não encontrado.');
    }

    const status = String(req.authUser?.user_type ?? '') === '1' ? 2 : 1;
    const updated = await prisma.agenda.update({
      where: { id: agendaId },
      data: {
        assistido_id: assistidoId,
        Status: status,
      },
      include: { assistido: { select: { id: true, nome: true } } },
    });

    res.json(serializeAgenda(updated));
  } catch (err) {
    next(err);
  }
});

agendasRouter.patch('/agendas/:agenda/info', async (req, res, next) => {
  try {
    const agendaId = parsePositiveId(req.params.agenda, 'agenda');
    const data = updateAgendaInfoSchema.parse(req.body);

    const agenda = await prisma.agenda.findUnique({ where: { id: agendaId } });
    if (!agenda) {
      throw new HttpError(404, 'Agenda não encontrada.');
    }

    const updated = await prisma.agenda.update({
      where: { id: agendaId },
      data: { info: data.info },
      include: { assistido: { select: { id: true, nome: true } } },
    });

    res.json(serializeAgenda(updated));
  } catch (err) {
    next(err);
  }
});

agendasRouter.get('/agendas/:agenda/nova-parte', async (req, res, next) => {
  try {
    const agendaId = parsePositiveId(req.params.agenda, 'agenda');
    const agenda = await prisma.agenda.findUnique({ where: { id: agendaId } });
    if (!agenda) {
      throw new HttpError(404, 'Agenda não encontrada.');
    }

    const search = String(req.query.search ?? '').trim();
    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const perPage = 20;
    const digits = search.replace(/\D+/g, '');

    const where = search
      ? {
          OR: [
            { nome: { contains: search } },
            { cpf: { contains: search } },
            ...(digits ? [{ cpf: { contains: digits } }] : []),
          ],
        }
      : undefined;

    const [total, rows] = await Promise.all([
      prisma.assistido.count({ where }),
      prisma.assistido.findMany({
        where,
        orderBy: { nome: 'asc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
    ]);

    res.json(
      buildPaginatedResponse(
        rows.map(serializeAssistido),
        total,
        page,
        perPage,
        `/api/agendas/${agendaId}/nova-parte`,
      ),
    );
  } catch (err) {
    next(err);
  }
});

agendasRouter.post('/agendas/:agenda/partes/:assistido', async (req, res, next) => {
  try {
    const agendaId = parsePositiveId(req.params.agenda, 'agenda');
    const assistidoId = parsePositiveId(req.params.assistido, 'assistido');

    const [agenda, assistido] = await Promise.all([
      prisma.agenda.findUnique({ where: { id: agendaId } }),
      prisma.assistido.findUnique({ where: { id: assistidoId } }),
    ]);
    if (!agenda || !assistido) {
      throw new HttpError(404, 'Agenda ou assistido não encontrado.');
    }

    const existing = await prisma.assistidoAgenda.findFirst({
      where: { agenda_id: agendaId, assistido_id: assistidoId },
    });

    const record =
      existing ??
      (await prisma.assistidoAgenda.create({
        data: {
          agenda_id: agendaId,
          assistido_id: assistidoId,
          nome_assistido: assistido.nome,
        },
      }));

    res.status(201).json(serializeAssistidoAgenda(record));
  } catch (err) {
    next(err);
  }
});

agendasRouter.delete('/assistidos/:assistido/agendas/:agenda', async (req, res, next) => {
  try {
    const assistidoId = parsePositiveId(req.params.assistido, 'assistido');
    const agendaId = parsePositiveId(req.params.agenda, 'agenda');

    await prisma.assistidoAgenda.deleteMany({
      where: {
        assistido_id: assistidoId,
        agenda_id: agendaId,
      },
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
