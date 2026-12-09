import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Assistido,
  AssistidoDetalhe,
  AssistidoPayload,
  PaginatedResponse,
} from '../models';

@Injectable({ providedIn: 'root' })
export class AssistidoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/assistidos`;

  list(search = '', page = 1): Observable<PaginatedResponse<Assistido>> {
    let params = new HttpParams().set('page', page);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<PaginatedResponse<Assistido>>(this.baseUrl, { params });
  }

  getInfo(id: number): Observable<AssistidoDetalhe> {
    return this.http.get<AssistidoDetalhe>(`${this.baseUrl}/${id}`);
  }

  create(payload: AssistidoPayload): Observable<Assistido> {
    return this.http.post<Assistido>(this.baseUrl, payload);
  }

  createForAgenda(agendaId: number, payload: AssistidoPayload): Observable<Assistido> {
    return this.http.post<Assistido>(`${environment.apiUrl}/agendas/${agendaId}/assistidos`, payload);
  }

  update(id: number, payload: AssistidoPayload): Observable<Assistido> {
    return this.http.put<Assistido>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
