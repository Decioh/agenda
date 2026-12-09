import { Agenda, AssistidoAgenda } from './agenda.model';

export interface Assistido {
  id: number;
  nome: string;
  nasc: string | null;
  cpf: string;
  email: string;
  telefone: string;
  created_at?: string;
  updated_at?: string;
}

export interface AssistidoPayload {
  nome: string;
  nasc: string | null;
  cpf: string;
  email: string;
  telefone: string;
}

export interface AssistidoDetalhe {
  assistido: Assistido;
  agendas: Agenda[];
  partes: AssistidoAgenda[];
}
