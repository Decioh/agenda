import { Assistido } from './assistido.model';

/**
 * 0 = disponível
 * 1 = agendado pendente (user_type === '2', Usuário NAJ)
 * 2 = agendado confirmado (user_type === '1', Mediador)
 */
export type AgendaStatus = 0 | 1 | 2;

export interface Agenda {
  id: number;
  start: string;
  end: string;
  dia: string;
  dur: number | null;
  vag_h: number;
  info: string | null;
  Status: AgendaStatus;
  user_id: number;
  assistido_id: number | null;
  assistido?: Pick<Assistido, 'id' | 'nome'> | null;
  created_at?: string;
  updated_at?: string;
}

export interface AssistidoAgenda {
  id: number;
  agenda_id: number | null;
  assistido_id: number | null;
  nome_assistido: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CriarAgendaLotePayload {
  start: string;
  fim: string;
  dur: number;
  vagas: number;
  vag_h: number;
  dias: number[];
}

export interface CalendarEventItem {
  id: number;
  assistido_id: number | null;
  start: string;
  end: string;
}

export interface CalendarActionPayload {
  type: 'add' | 'update' | 'delete';
  id?: number;
  assistido_id?: number | null;
  start?: string;
  end?: string;
}
