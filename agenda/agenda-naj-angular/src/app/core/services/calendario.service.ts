import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CalendarActionPayload, CalendarEventItem } from '../models';

@Injectable({ providedIn: 'root' })
export class CalendarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/calendario`;

  listEvents(start: string, end: string): Observable<CalendarEventItem[]> {
    const params = new HttpParams().set('start', start).set('end', end);
    return this.http.get<CalendarEventItem[]>(this.baseUrl, { params });
  }

  dispatchAction(payload: CalendarActionPayload): Observable<CalendarEventItem | { deleted: boolean }> {
    return this.http.post<CalendarEventItem | { deleted: boolean }>(`${this.baseUrl}/action`, payload);
  }
}
