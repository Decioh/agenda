import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Agenda,
  Assistido,
  AssistidoAgenda,
  CriarAgendaLotePayload,
  PaginatedResponse,
} from '../models';

@Injectable({ providedIn: 'root' })
export class AgendaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  listMediacao(): Observable<Agenda[]> {
    return this.http.get<Agenda[]>(`${this.apiUrl}/mediacao/agendamentos`);
  }

  createBatch(payload: CriarAgendaLotePayload): Observable<{ created: number }> {
    return this.http.post<{ created: number }>(`${this.apiUrl}/mediacao/agendas`, payload);
  }

  toggleStatus(agendaId: number): Observable<Agenda> {
    return this.http.patch<Agenda>(`${this.apiUrl}/mediacao/agendamentos/${agendaId}/status`, {});
  }

  cancelarAgendamento(agendaId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/mediacao/agendamentos/${agendaId}`);
  }

  listHorariosParaAssistido(assistidoId: number, page = 1): Observable<PaginatedResponse<Agenda>> {
    const params = new HttpParams().set('page', page);
    return this.http.get<PaginatedResponse<Agenda>>(
      `${this.apiUrl}/assistidos/${assistidoId}/agendar`,
      { params },
    );
  }

  reservarHorario(assistidoId: number, agendaId: number): Observable<Agenda> {
    return this.http.post<Agenda>(
      `${this.apiUrl}/assistidos/${assistidoId}/agendar/${agendaId}`,
      {},
    );
  }

  salvarInfo(agendaId: number, info: string): Observable<Agenda> {
    return this.http.patch<Agenda>(`${this.apiUrl}/agendas/${agendaId}/info`, { info });
  }

  buscarNovaParte(
    agendaId: number,
    search = '',
    page = 1,
  ): Observable<PaginatedResponse<Assistido>> {
    let params = new HttpParams().set('page', page);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<PaginatedResponse<Assistido>>(
      `${this.apiUrl}/agendas/${agendaId}/nova-parte`,
      { params },
    );
  }

  vincularParte(agendaId: number, assistidoId: number): Observable<AssistidoAgenda> {
    return this.http.post<AssistidoAgenda>(
      `${this.apiUrl}/agendas/${agendaId}/partes/${assistidoId}`,
      {},
    );
  }

  removerParte(assistidoId: number, agendaId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/assistidos/${assistidoId}/agendas/${agendaId}`,
    );
  }
}
