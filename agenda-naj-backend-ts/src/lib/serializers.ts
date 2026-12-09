import type { Agenda, Assistido, AssistidoAgenda, User } from '@prisma/client';
import { formatDateOnly, formatDateTimeSql } from './dates.js';

export function serializeUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    email_verified_at: user.email_verified_at ? user.email_verified_at.toISOString() : null,
    telefone: user.telefone,
    cpf: user.cpf,
    status: user.status === '2' ? '2' : '1',
    user_type: user.user_type === '1' ? '1' : '2',
    current_team_id: user.current_team_id,
    profile_photo_path: user.profile_photo_path,
    created_at: user.created_at?.toISOString(),
    updated_at: user.updated_at?.toISOString(),
  };
}

export function serializeAssistido(item: Assistido) {
  return {
    id: item.id,
    nome: item.nome,
    nasc: formatDateOnly(item.nasc),
    cpf: item.cpf.trim(),
    email: item.email.trim(),
    telefone: item.telefone.trim(),
    created_at: item.created_at?.toISOString(),
    updated_at: item.updated_at?.toISOString(),
  };
}

type AgendaWithAssistido = Agenda & {
  assistido?: { id: number; nome: string } | null;
};

export function serializeAgenda(item: AgendaWithAssistido) {
  return {
    id: item.id,
    start: formatDateTimeSql(item.start),
    end: formatDateTimeSql(item.end),
    dia: item.dia,
    dur: item.dur,
    vag_h: item.vag_h,
    info: item.info,
    Status: item.Status,
    user_id: item.user_id,
    assistido_id: item.assistido_id,
    ...(item.assistido !== undefined ? { assistido: item.assistido } : {}),
    created_at: item.created_at?.toISOString(),
    updated_at: item.updated_at?.toISOString(),
  };
}

export function serializeAssistidoAgenda(item: AssistidoAgenda) {
  return {
    id: item.id,
    agenda_id: item.agenda_id,
    assistido_id: item.assistido_id,
    nome_assistido: item.nome_assistido,
    created_at: item.created_at?.toISOString(),
    updated_at: item.updated_at?.toISOString(),
  };
}

export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  perPage: number,
  basePath: string,
) {
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  return {
    data,
    current_page: page,
    last_page: lastPage,
    per_page: perPage,
    total,
    next_page_url: page < lastPage ? `${basePath}?page=${page + 1}` : null,
    prev_page_url: page > 1 ? `${basePath}?page=${page - 1}` : null,
  };
}
