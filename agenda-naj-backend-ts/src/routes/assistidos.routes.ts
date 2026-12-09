import { Router } from 'express';
import { parseDateOnlyUtc } from '../lib/dates.js';
import { HttpError, parsePositiveId } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import {
  buildPaginatedResponse,
  serializeAgenda,
  serializeAssistido,
  serializeAssistidoAgenda,
} from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { assistidoSchema } from '../schemas/validation.js';

/**
 * Lacuna explícita: app/Http/Controllers/AssistidoController.php original
 * não pôde ser lido no Drive (Entity not found); regras extras não foram inventadas.
 */
export const assistidosRouter = Router();

assistidosRouter.use(requireAuth);

assistidosRouter.get('/assistidos', async (req, res, next) => {
  try {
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
        '/api/assistidos',
      ),
    );
  } catch (err) {
    next(err);
  }
});

assistidosRouter.post('/assistidos', async (req, res, next) => {
  try {
    const data = assistidoSchema.parse(req.body);
    const created = await prisma.assistido.create({
      data: {
        nome: data.nome,
        nasc: parseDateOnlyUtc(data.nasc),
        cpf: data.cpf,
        email: data.email,
        telefone: data.telefone,
      },
    });
    res.status(201).json(serializeAssistido(created));
  } catch (err) {
    next(err);
  }
});

assistidosRouter.get('/assistidos/:assistido', async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.assistido, 'assistido');
    const assistido = await prisma.assistido.findUnique({ where: { id } });
    if (!assistido) {
      throw new HttpError(404, 'Assistido não encontrado.');
    }

    const agendas = await prisma.agenda.findMany({
      where: { assistido_id: assistido.id },
      orderBy: { start: 'asc' },
    });

    const agendaIds = agendas.map((a) => a.id);
    const partes =
      agendaIds.length === 0
        ? []
        : await prisma.assistidoAgenda.findMany({
            where: { agenda_id: { in: agendaIds } },
          });

    res.json({
      assistido: serializeAssistido(assistido),
      agendas: agendas.map(serializeAgenda),
      partes: partes.map(serializeAssistidoAgenda),
    });
  } catch (err) {
    next(err);
  }
});

assistidosRouter.put('/assistidos/:assistido', async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.assistido, 'assistido');
    const data = assistidoSchema.parse(req.body);

    const existing = await prisma.assistido.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Assistido não encontrado.');
    }

    const updated = await prisma.assistido.update({
      where: { id },
      data: {
        nome: data.nome,
        nasc: parseDateOnlyUtc(data.nasc),
        cpf: data.cpf,
        email: data.email,
        telefone: data.telefone,
      },
    });

    res.json(serializeAssistido(updated));
  } catch (err) {
    next(err);
  }
});

assistidosRouter.delete('/assistidos/:assistido', async (req, res, next) => {
  try {
    const id = parsePositiveId(req.params.assistido, 'assistido');
    const existing = await prisma.assistido.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Assistido não encontrado.');
    }

    await prisma.assistido.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

assistidosRouter.post('/agendas/:agenda/assistidos', async (req, res, next) => {
  try {
    const agendaId = parsePositiveId(req.params.agenda, 'agenda');
    const data = assistidoSchema.parse(req.body);

    const agenda = await prisma.agenda.findUnique({ where: { id: agendaId } });
    if (!agenda) {
      throw new HttpError(404, 'Agenda não encontrada.');
    }

    const assistido = await prisma.assistido.create({
      data: {
        nome: data.nome,
        nasc: parseDateOnlyUtc(data.nasc),
        cpf: data.cpf,
        email: data.email,
        telefone: data.telefone,
      },
    });

    await prisma.assistidoAgenda.create({
      data: {
        agenda_id: agenda.id,
        assistido_id: assistido.id,
        nome_assistido: assistido.nome,
      },
    });

    res.status(201).json(serializeAssistido(assistido));
  } catch (err) {
    next(err);
  }
});
