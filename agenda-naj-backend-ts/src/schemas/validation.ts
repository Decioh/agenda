import { z } from 'zod';
import { parseDateOnlyUtc, parseLocalDateTime } from '../lib/dates.js';

const onlyDigits = (v: unknown) => String(v ?? '').replace(/\D+/g, '');

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail.').email('E-mail inválido.'),
  password: z.string().min(1, 'Informe a senha.'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome.').max(255, 'Máximo de 255 caracteres.'),
    email: z
      .string()
      .trim()
      .min(1, 'Informe o e-mail.')
      .email('E-mail inválido.')
      .max(255, 'Máximo de 255 caracteres.'),
    cpf: z.preprocess(onlyDigits, z.string().regex(/^\d{11}$/, 'CPF deve ter 11 dígitos.')),
    telefone: z.preprocess(
      onlyDigits,
      z.string().regex(/^\d{10,11}$/, 'Telefone deve ter 10 ou 11 dígitos.'),
    ),
    password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres.'),
    password_confirmation: z.string().min(1, 'Confirme a senha.'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    path: ['password'],
    message: 'A confirmação de senha não confere.',
  });

export const assistidoSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome.').max(255, 'Máximo de 255 caracteres.'),
  nasc: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (v && v.trim() ? v.trim() : null))
    .refine((v) => v === null || parseDateOnlyUtc(v) !== null, {
      message: 'Data de nascimento inválida.',
    }),
  cpf: z.preprocess(onlyDigits, z.string().regex(/^\d{11}$/, 'CPF deve ter 11 dígitos.')),
  email: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail.')
    .email('E-mail inválido.')
    .max(45, 'E-mail deve ter no máximo 45 caracteres.'),
  telefone: z.preprocess(
    onlyDigits,
    z.string().regex(/^\d{10,11}$/, 'Telefone deve ter 10 ou 11 dígitos.'),
  ),
});

const legacyWeekdayMap = [
  ['dom', 0],
  ['seg', 1],
  ['ter', 2],
  ['qua', 3],
  ['qui', 4],
  ['sex', 5],
  ['sab', 6],
] as const;

export const storeAgendaLoteSchema = z.preprocess(
  (raw) => {
    if (!raw || typeof raw !== 'object') {
      return raw;
    }
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.dias)) {
      return obj;
    }
    const dias: number[] = [];
    for (const [key, dayIndex] of legacyWeekdayMap) {
      if (obj[key] !== undefined && obj[key] !== null && obj[key] !== false) {
        dias.push(dayIndex);
      }
    }
    return { ...obj, dias };
  },
  z
    .object({
      start: z
        .string()
        .min(1, 'Informe o começo.')
        .refine((v) => parseLocalDateTime(v) !== null, 'Data inicial inválida.'),
      fim: z
        .string()
        .min(1, 'Informe o final.')
        .refine((v) => parseLocalDateTime(v) !== null, 'Data final inválida.'),
      dur: z.coerce.number().int().min(1, 'Mínimo 1 minuto.').max(60, 'Máximo 60 minutos.'),
      vagas: z.coerce.number().int().min(1, 'Mínimo 1 vaga.').max(40, 'Máximo 40 vagas.'),
      vag_h: z.coerce
        .number()
        .int()
        .min(1, 'Mínimo 1 atendimento simultâneo.')
        .max(40, 'Máximo 40 atendimentos simultâneos.'),
      dias: z
        .array(z.coerce.number().int().min(0).max(6))
        .transform((arr) => Array.from(new Set(arr)))
        .refine((arr) => arr.length >= 1, 'Selecione pelo menos um dia da semana.'),
    })
    .refine(
      (data) => {
        const s = parseLocalDateTime(data.start);
        const f = parseLocalDateTime(data.fim);
        return s !== null && f !== null && f.getTime() >= s.getTime();
      },
      {
        path: ['fim'],
        message: 'A data final deve ser igual ou posterior ao começo.',
      },
    ),
);

export const updateAgendaInfoSchema = z.object({
  info: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (v === undefined ? null : v))
    .refine((v) => v === null || v.length <= 5000, 'Máximo de 5000 caracteres.'),
});

export const calendarActionSchema = z
  .object({
    type: z.enum(['add', 'update', 'delete']),
    id: z.coerce.number().int().positive().optional(),
    assistido_id: z
      .union([z.coerce.number().int().positive(), z.null(), z.undefined()])
      .transform((v) => (v === undefined ? null : v)),
    start: z.string().optional(),
    end: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if ((data.type === 'update' || data.type === 'delete') && !data.id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['id'],
        message: 'Informe o ID do agendamento.',
      });
    }

    if (data.type === 'add' || data.type === 'update') {
      const s = data.start ? parseLocalDateTime(data.start) : null;
      const e = data.end ? parseLocalDateTime(data.end) : null;

      if (!s) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['start'],
          message: 'Informe uma data/hora inicial válida.',
        });
      }
      if (!e) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['end'],
          message: 'Informe uma data/hora final válida.',
        });
      }
      if (s && e && e.getTime() < s.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['end'],
          message: 'O término deve ser igual ou posterior ao início.',
        });
      }
    }
  });
